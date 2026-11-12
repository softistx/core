import { MapperKind, mapSchema } from '@graphql-tools/utils';
import type {
	GraphQLFieldConfig,
	GraphQLFieldResolver,
	GraphQLSchema,
} from 'graphql';
import { defaultFieldResolver, isNonNullType } from 'graphql';
import { graphqlEntry } from '../compile/lookup';
import { parseRules } from '../load-rules';
import type { EvaluateResult } from '../rest/evaluator';
import {
	assertAllowed,
	decideNamed,
	decideUnmatched,
	type FieldCall,
	type GuardOptions,
} from './guard';

export interface ApplyGraphqlPolicyOptions extends GuardOptions {
	/**
	 * When a rule targets a field whose GraphQL type is non-null, a DENY on
	 * that field can't just null the field itself — per the GraphQL spec, a
	 * resolver error on a non-null field propagates to the nearest nullable
	 * ancestor, which can wipe out unrelated sibling data (or the entire
	 * response) instead of just hiding the denied field. Defaults to `true`:
	 * `applyGraphqlPolicy` throws at wrap time (schema/server startup) for
	 * any such field, forcing a conscious choice — mark the field nullable,
	 * or pass `strict: false` to acknowledge the cascade and proceed anyway.
	 */
	strict?: boolean;

	/**
	 * The resolver a guarded field falls back to when it has none of its own.
	 * Defaults to `defaultFieldResolver`. A server whose execution uses another
	 * `fieldResolver` must pass the same one here: the guard replaces the
	 * field's `resolve`, so graphql-js would never reach its own fallback.
	 */
	fieldResolver?: GraphQLFieldResolver<unknown, unknown>;

	/**
	 * The same for `subscribe`: used when a guarded subscription field has no
	 * `subscribe` of its own. Defaults to `defaultFieldResolver`. A server
	 * using an execution-level `subscribeFieldResolver` must pass it here too.
	 */
	subscribeFieldResolver?: GraphQLFieldResolver<unknown, unknown>;
}

export class NonNullRuleFieldError extends Error {
	constructor(typeName: string, fieldName: string) {
		super(
			`applyGraphqlPolicy: rule targets ${typeName}.${fieldName}, which is ` +
				'a non-null field. A DENY on a non-null field propagates to the ' +
				'nearest nullable ancestor per the GraphQL spec, which can null out ' +
				'unrelated sibling data instead of just this field. Mark the field ' +
				'nullable in the schema, or pass `strict: false` to ' +
				'applyGraphqlPolicy to acknowledge the cascade and proceed anyway.',
		);
		this.name = 'NonNullRuleFieldError';
	}
}

/**
 * Wraps the resolvers of a `GraphQLSchema` with the authorization rules in
 * `policy.graphql`, producing a new schema — the original is not mutated.
 *
 * For every `typeName.fieldName` that has a rule entry (this covers `Query`/
 * `Mutation`/`Subscription` root fields as well as any other object type
 * declared in the policy, e.g. `User.email`), the field's resolver is
 * replaced with a wrapper that runs the same checks as `evaluateGraphql` —
 * authentication floor, authorities, permissions, expression, then any `keto` and `relations` rungs — and
 * either throws a `GraphQLError` or delegates to the original resolver
 * (`defaultFieldResolver` when the field had none). A subscription field is
 * checked a second time, before its `subscribe` function runs, so a denied
 * subscription never creates its async iterator. Fields with no rule entry are
 * left untouched, with one exception: under `global.unmatched: deny` (with or
 * without a `graphql:` block), every
 * root field of `Query`, `Mutation` and `Subscription` that no rule names is
 * refused the way `evaluateRest` refuses an unnamed path (401 for an anonymous
 * caller, 403 otherwise). Non-root fields are never wrapped without a rule, and
 * introspection (`__schema`, `__type`, `__typename`) is not a field of those
 * types, so it stays open.
 *
 * The error carries the code the refusal earned: `UNAUTHENTICATED` for a
 * caller the floor turned away, `NOT_FOUND` for a `keto` or `relations` rung declaring it, and
 * `FORBIDDEN` otherwise. Its message is the rule's i18n key when it named one
 * — the same keys `@check` uses, so a field guarded here and a field guarded
 * by the directive refuse in the same words.
 *
 * By default (`strict: true`), throws `NonNullRuleFieldError` at wrap time
 * for any rule-covered field whose GraphQL type is non-null — see
 * `ApplyGraphqlPolicyOptions.strict`.
 *
 * `rawRules` is a raw/unvalidated rules document (e.g. a static YAML import,
 * or `loadRawRulesFromEnv`'s output) — validated and compiled internally via
 * `parseRules`, once, when `applyGraphqlPolicy(...)` is called, not per
 * request.
 *
 * Call once at server startup, after building the executable schema, and
 * serve the returned schema instead of the original.
 */
export function applyGraphqlPolicy(
	schema: GraphQLSchema,
	rawRules: unknown,
	options: ApplyGraphqlPolicyOptions,
): GraphQLSchema {
	const policy = parseRules(rawRules);
	const denyUnmatched = policy.global?.unmatched === 'deny';
	// Nothing to guard: no rule names a field and no default would apply.
	if (!policy.graphql && !denyUnmatched) return schema;
	const rootNames = new Set(
		[
			schema.getQueryType(),
			schema.getMutationType(),
			schema.getSubscriptionType(),
		].flatMap((type) => (type ? [type.name] : [])),
	);
	const subscriptionName = schema.getSubscriptionType()?.name;

	return mapSchema(schema, {
		[MapperKind.OBJECT_FIELD]: (fieldConfig, fieldName, typeName) => {
			const named = Boolean(graphqlEntry(policy.graphql, typeName, fieldName));
			if (!named && !(denyUnmatched && rootNames.has(typeName))) {
				return fieldConfig;
			}
			if (
				named &&
				(options.strict ?? true) &&
				isNonNullType(fieldConfig.type)
			) {
				throw new NonNullRuleFieldError(typeName, fieldName);
			}
			const decide = (
				call: FieldCall,
			): Promise<EvaluateResult> | EvaluateResult =>
				named
					? decideNamed(policy, options, call)
					: decideUnmatched(options, call);
			return guardField(fieldConfig, typeName, fieldName, decide, {
				options,
				subscription: typeName === subscriptionName,
			});
		},
	});
}

type Decide = (call: FieldCall) => Promise<EvaluateResult> | EvaluateResult;

/**
 * The field with `resolve` wrapped, and `subscribe` too on a subscription
 * field. A denied subscription must be refused before its async iterator
 * exists: nothing is subscribed to, and `graphql.subscribe` answers with the
 * error instead of a stream. A field with no `subscribe` of its own is wrapped
 * too, around `options.subscribeFieldResolver`, because graphql-js would
 * otherwise reach its execution-level fallback with no check in front of it.
 */
function guardField(
	fieldConfig: GraphQLFieldConfig<unknown, unknown>,
	typeName: string,
	fieldName: string,
	decide: Decide,
	{
		options,
		subscription,
	}: { options: ApplyGraphqlPolicyOptions; subscription: boolean },
): GraphQLFieldConfig<unknown, unknown> {
	const guard =
		(original: GraphQLFieldResolver<unknown, unknown>) =>
		async (...[source, args, context, info]: Parameters<typeof original>) => {
			assertAllowed(
				await decide({ typeName, fieldName, source, args, context, info }),
			);
			return original(source, args, context, info);
		};
	return {
		...fieldConfig,
		resolve: guard(
			fieldConfig.resolve ?? options.fieldResolver ?? defaultFieldResolver,
		),
		...(subscription
			? {
					subscribe: guard(
						fieldConfig.subscribe ??
							options.subscribeFieldResolver ??
							defaultFieldResolver,
					),
				}
			: {}),
	};
}

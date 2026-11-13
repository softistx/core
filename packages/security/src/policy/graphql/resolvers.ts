import { MapperKind, mapSchema } from '@graphql-tools/utils';
import type { GraphQLFieldResolver, GraphQLSchema } from 'graphql';
import { isNonNullType } from 'graphql';
import { graphqlEntry } from '../compile/lookup';
import { parseRules } from '../load-rules';
import { NOOP_LOGGER } from '../logger';
import { isPolicySource } from '../source';
import { assertNotSourceLike } from '../source/source-like';
import { guardField } from './field-guard';
import {
	decideNamed,
	decideUnmatched,
	type FieldCall,
	type GuardOptions,
} from './guard';
import { rootTypeNames } from './root-names';
import { applySourcePolicy } from './source-guard';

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
	 * Skipped for a `PolicySource` (the rules are not known at wrap time);
	 * passing `true` then logs a warning.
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
 * request. It may instead be a `PolicySource` (`remotePolicy()`,
 * `staticPolicySource()`): every field is then wrapped and each call is decided
 * against `source.current()`, so the rules swap without a restart; while the
 * source holds none, the call fails with the code `SERVICE_UNAVAILABLE` (HTTP 503) and
 * the outage is logged once per withdrawal. The `strict` check on non-null
 * fields cannot run then, since the rules are not known at wrap time; passing
 * `strict: true` logs a warning that it is skipped. An object that is
 * source-like but not a valid `PolicySource` throws instead of being read as
 * rules.
 *
 * Call once at server startup, after building the executable schema, and
 * serve the returned schema instead of the original.
 */
export function applyGraphqlPolicy(
	schema: GraphQLSchema,
	rawRules: unknown,
	options: ApplyGraphqlPolicyOptions,
): GraphQLSchema {
	if (isPolicySource(rawRules)) {
		if (options.strict === true) {
			(options.logger ?? NOOP_LOGGER).warn(
				'applyGraphqlPolicy: `strict` is skipped for a PolicySource, the rules are not known at wrap time',
			);
		}
		return applySourcePolicy(schema, rawRules, options);
	}
	assertNotSourceLike(rawRules);
	const policy = parseRules(rawRules);
	const denyUnmatched = policy.global?.unmatched === 'deny';
	// Nothing to guard: no rule names a field and no default would apply.
	if (!policy.graphql && !denyUnmatched) return schema;
	const { rootNames, subscriptionName } = rootTypeNames(schema);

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
			const decide = (call: FieldCall) =>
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

import type { GraphQLFieldConfig, GraphQLFieldResolver } from 'graphql';
import { defaultFieldResolver } from 'graphql';
import type { EvaluateResult } from '../rest/evaluator';
import { assertAllowed, type FieldCall, type GuardOptions } from './guard';

/** `null`: nothing guards this call, the original resolver runs as it is. */
export type Decide = (
	call: FieldCall,
) => Promise<EvaluateResult> | EvaluateResult | null;

export interface FieldGuardOptions {
	/** Used when a guarded field has no `resolve` of its own. */
	fieldResolver?: GraphQLFieldResolver<unknown, unknown>;
	/** Used when a guarded subscription field has no `subscribe` of its own. */
	subscribeFieldResolver?: GraphQLFieldResolver<unknown, unknown>;
}

/**
 * The field with `resolve` wrapped, and `subscribe` too on a subscription
 * field. A denied subscription must be refused before its async iterator
 * exists: nothing is subscribed to, and `graphql.subscribe` answers with the
 * error instead of a stream. A field with no `subscribe` of its own is wrapped
 * too, around `options.subscribeFieldResolver`, because graphql-js would
 * otherwise reach its execution-level fallback with no check in front of it.
 *
 * A `decide` that answers `null` leaves the call to the original resolver
 * without a promise in between, which keeps a field no rule names cheap.
 */
export function guardField(
	fieldConfig: GraphQLFieldConfig<unknown, unknown>,
	typeName: string,
	fieldName: string,
	decide: Decide,
	{
		options,
		subscription,
	}: {
		options: FieldGuardOptions & Pick<GuardOptions, 'logger' | 'getClaims'>;
		subscription: boolean;
	},
): GraphQLFieldConfig<unknown, unknown> {
	const guard =
		(original: GraphQLFieldResolver<unknown, unknown>) =>
		(...[source, args, context, info]: Parameters<typeof original>) => {
			const decision = decide({
				typeName,
				fieldName,
				source,
				args,
				context,
				info,
			});
			if (decision === null) return original(source, args, context, info);
			return Promise.resolve(decision).then((result) => {
				assertAllowed(result, `${typeName}.${fieldName}`, options.logger, () =>
					options.getClaims(context),
				);
				return original(source, args, context, info);
			});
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

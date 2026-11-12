import { MapperKind, mapSchema } from '@graphql-tools/utils';
import { ErrorCode } from '@softistx/shared-exceptions';
import { logger } from '@softistx/shared-logging';
import { GraphQLError, type GraphQLSchema } from 'graphql';
import { graphqlEntry } from '../compile/lookup';
import type { PolicySource } from '../source';
import { outageReporter } from '../source/outage';
import { type Decide, type FieldGuardOptions, guardField } from './field-guard';
import { decideNamed, decideUnmatched, type GuardOptions } from './guard';
import { rootTypeNames } from './root-names';

export type SourceGuardOptions = GuardOptions & FieldGuardOptions;

/** The refusal while the source holds no policy: fail closed, never allow. */
export function unavailable(): GraphQLError {
	return new GraphQLError('errors.service-unavailable', {
		extensions: {
			code: ErrorCode.ServiceUnavailable,
			http: { status: 503 },
			reason: 'the policy source holds no policy',
		},
	});
}

/**
 * `applyGraphqlPolicy` over a `PolicySource`. The rules can change, so every
 * object field is wrapped (and every subscription's `subscribe`), and each call
 * is decided against `source.current()` at the time it runs.
 */
export function applySourcePolicy(
	schema: GraphQLSchema,
	source: PolicySource,
	options: SourceGuardOptions,
): GraphQLSchema {
	const { rootNames, subscriptionName } = rootTypeNames(schema);
	const noteOutage = outageReporter(() =>
		logger.error('Policy UNAVAILABLE: the policy source holds no policy'),
	);
	return mapSchema(schema, {
		[MapperKind.OBJECT_FIELD]: (fieldConfig, fieldName, typeName) => {
			const decide: Decide = (call) => {
				const policy = source.current();
				noteOutage(policy);
				if (!policy) throw unavailable();
				if (graphqlEntry(policy.graphql, typeName, fieldName)) {
					return decideNamed(policy, options, call);
				}
				if (policy.global?.unmatched === 'deny' && rootNames.has(typeName)) {
					return decideUnmatched(options, call);
				}
				return null;
			};
			return guardField(fieldConfig, typeName, fieldName, decide, {
				options,
				subscription: typeName === subscriptionName,
			});
		},
	});
}

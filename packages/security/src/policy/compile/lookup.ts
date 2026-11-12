import type { CompiledGraphqlEntry, CompiledPolicy } from './types';

/**
 * The compiled rule for `type.field`, or `undefined`. Own properties only: the
 * maps are plain objects, so a root field named `constructor` or `toString`
 * would otherwise find `Object.prototype`'s and count as covered.
 */
export function graphqlEntry(
	graphql: CompiledPolicy['graphql'],
	type: string,
	field: string,
): CompiledGraphqlEntry | undefined {
	if (!graphql || !Object.hasOwn(graphql, type)) return undefined;
	const fields = graphql[type];
	if (!fields || !Object.hasOwn(fields, field)) return undefined;
	return fields[field];
}

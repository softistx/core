import type { GraphQLSchema } from 'graphql';

/** The names of the root types a schema has, and the subscription root's. */
export function rootTypeNames(schema: GraphQLSchema) {
	const rootNames = new Set(
		[
			schema.getQueryType(),
			schema.getMutationType(),
			schema.getSubscriptionType(),
		].flatMap((type) => (type ? [type.name] : [])),
	);
	return { rootNames, subscriptionName: schema.getSubscriptionType()?.name };
}

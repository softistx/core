import {
	GraphQLObjectType,
	GraphQLSchema,
	GraphQLString,
	graphql,
} from 'graphql';

/** Counters show which resolvers and which `subscribe` ran. */
export function buildCountingSchema() {
	const calls = { resolved: [] as string[], subscribed: [] as string[] };
	const field = (name: string) => ({
		type: GraphQLString,
		resolve: () => {
			calls.resolved.push(name);
			return name;
		},
	});
	const events = (name: string) => ({
		type: GraphQLString,
		subscribe: () => {
			calls.subscribed.push(name);
			return (async function* () {
				for (let i = 0; i < 5; i++) yield { [name]: `event-${i}` };
			})();
		},
	});
	const note = new GraphQLObjectType({
		name: 'Note',
		fields: { title: { type: GraphQLString, resolve: () => 'a title' } },
	});
	const schema = new GraphQLSchema({
		query: new GraphQLObjectType({
			name: 'Query',
			fields: {
				named: field('named'),
				open: field('open'),
				note: { type: note, resolve: () => ({}) },
			},
		}),
		subscription: new GraphQLObjectType({
			name: 'Subscription',
			fields: { named: events('named'), open: events('open') },
		}),
	});
	return { schema, calls };
}

export const run = (schema: GraphQLSchema, source: string) =>
	graphql({ schema, source, contextValue: {} });

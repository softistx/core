import { describe, expect, it } from 'bun:test';
import {
	type ExecutionResult,
	GraphQLNonNull,
	GraphQLObjectType,
	GraphQLSchema,
	GraphQLString,
	graphql,
	parse,
	subscribe,
} from 'graphql';
import type { Rules } from '../rules.schema';
import { reasonOf } from './refusal.fixtures';
import { applyGraphqlPolicy } from './resolvers';

/** The counters show which resolvers and which `subscribe` ran. */
function buildSchema(calls: { resolved: string[]; subscribed: string[] }) {
	const note = new GraphQLObjectType({
		name: 'Note',
		fields: { title: { type: GraphQLString, resolve: () => 'a title' } },
	});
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
				yield { [name]: 'event' };
			})();
		},
	});
	return new GraphQLSchema({
		query: new GraphQLObjectType({
			name: 'Query',
			fields: {
				named: field('named'),
				open: field('open'),
				note: { type: note, resolve: () => ({}) },
			},
		}),
		mutation: new GraphQLObjectType({
			name: 'Mutation',
			fields: { named: field('mNamed'), open: field('mOpen') },
		}),
		subscription: new GraphQLObjectType({
			name: 'Subscription',
			fields: { named: events('named'), open: events('open') },
		}),
	});
}

const deny = (graphqlRules: Rules['graphql'], unmatched = 'deny') =>
	({ global: { unmatched }, graphql: graphqlRules }) as Rules;

const namedOnly: Rules['graphql'] = {
	Query: { named: { authenticated: true } },
	Mutation: { named: { authenticated: true } },
	Subscription: { named: { authenticated: true } },
};

const signedIn = () => ({ sub: 'user-1' });
const anonymous = () => ({ sub: '' });

function fresh() {
	const calls = { resolved: [] as string[], subscribed: [] as string[] };
	return { calls, schema: buildSchema(calls) };
}

const run = (schema: GraphQLSchema, source: string) =>
	graphql({ schema, source, contextValue: {} });

describe('applyGraphqlPolicy: unmatched deny on root fields', () => {
	it('denies a Query root field no rule names, and never calls its resolver', async () => {
		const { schema, calls } = fresh();
		const guarded = applyGraphqlPolicy(schema, deny(namedOnly), {
			getClaims: signedIn,
		});
		const result = await run(guarded, '{ open }');
		expect(result.data).toEqual({ open: null });
		expect(result.errors?.[0]?.extensions?.['code']).toBe('FORBIDDEN');
		expect(reasonOf(result.errors?.[0])).toContain(
			'No rule matched Query.open, and `global.unmatched` is deny',
		);
		expect(calls.resolved).toEqual([]);
	});

	it('denies a Mutation root field no rule names', async () => {
		const { schema, calls } = fresh();
		const guarded = applyGraphqlPolicy(schema, deny(namedOnly), {
			getClaims: signedIn,
		});
		const result = await run(guarded, 'mutation { open }');
		expect(result.errors?.[0]?.extensions?.['code']).toBe('FORBIDDEN');
		expect(reasonOf(result.errors?.[0])).toContain('Mutation.open');
		expect(calls.resolved).toEqual([]);
	});

	it('answers UNAUTHENTICATED to an anonymous caller, as the REST guard answers 401', async () => {
		const { schema } = fresh();
		const guarded = applyGraphqlPolicy(schema, deny(namedOnly), {
			getClaims: anonymous,
		});
		const result = await run(guarded, '{ open }');
		expect(result.errors?.[0]?.extensions?.['code']).toBe('UNAUTHENTICATED');
	});

	it('leaves a field a rule names exactly as it was', async () => {
		const { schema, calls } = fresh();
		const guarded = applyGraphqlPolicy(schema, deny(namedOnly), {
			getClaims: signedIn,
		});
		const ok = await run(guarded, '{ named }');
		expect(ok.errors).toBeUndefined();
		expect(ok.data).toEqual({ named: 'named' });
		expect(calls.resolved).toEqual(['named']);

		const refused = applyGraphqlPolicy(schema, deny(namedOnly), {
			getClaims: anonymous,
		});
		const result = await run(refused, '{ named }');
		expect(result.errors?.[0]?.extensions?.['code']).toBe('UNAUTHENTICATED');
	});

	it('never wraps a field of a non-root type without a rule', async () => {
		const { schema } = fresh();
		const guarded = applyGraphqlPolicy(
			schema,
			deny({
				...namedOnly,
				Query: { named: {}, note: { public: true } },
			} as Rules['graphql']),
			{ getClaims: anonymous },
		);
		const result = await run(guarded, '{ note { title } }');
		expect(result.errors).toBeUndefined();
		expect(result.data).toEqual({ note: { title: 'a title' } });
	});

	it.each([
		['unmatched: allow', deny(namedOnly, 'allow')],
		['no global block', { graphql: namedOnly } as Rules],
	])('changes nothing under %s', async (_name, rules) => {
		const { schema, calls } = fresh();
		const guarded = applyGraphqlPolicy(schema, rules, { getClaims: anonymous });
		const query = await run(guarded, '{ open }');
		const mutation = await run(guarded, 'mutation { open }');
		expect(query.errors).toBeUndefined();
		expect(mutation.errors).toBeUndefined();
		expect(calls.resolved).toEqual(['open', 'mOpen']);
	});

	it('denies uncovered root fields even when the document has no `graphql:` block', async () => {
		const { schema, calls } = fresh();
		const rules = { global: { unmatched: 'deny' }, rest: {} } as Rules;
		const guarded = applyGraphqlPolicy(schema, rules, { getClaims: signedIn });
		const result = await run(guarded, '{ open }');
		expect(result.errors?.[0]?.extensions?.['code']).toBe('FORBIDDEN');
		expect(calls.resolved).toEqual([]);
		const sub = (await subscribe({
			schema: guarded,
			document: parse('subscription { open }'),
			contextValue: {},
		})) as ExecutionResult;
		expect(reasonOf(sub.errors?.[0])).toContain('Subscription.open');
		expect(calls.subscribed).toEqual([]);
	});

	it('returns the schema itself when there is neither a `graphql:` block nor `deny`', () => {
		const { schema } = fresh();
		const rules = { rest: {} } as Rules;
		expect(applyGraphqlPolicy(schema, rules, { getClaims: anonymous })).toBe(
			schema,
		);
	});

	it('does not throw on an uncovered non-null root field, whatever `strict` says, and its refusal nulls data', async () => {
		const schema = new GraphQLSchema({
			query: new GraphQLObjectType({
				name: 'Query',
				fields: {
					named: { type: GraphQLString, resolve: () => 'named' },
					ping: {
						type: new GraphQLNonNull(GraphQLString),
						resolve: () => 'pong',
					},
				},
			}),
		});
		const rules = deny({ Query: { named: { authenticated: true } } });
		for (const strict of [true, false, undefined]) {
			const guarded = applyGraphqlPolicy(schema, rules, {
				getClaims: signedIn,
				...(strict === undefined ? {} : { strict }),
			});
			const result = await run(guarded, '{ named ping }');
			expect(result.data).toBeNull();
			expect(result.errors?.[0]?.extensions?.['code']).toBe('FORBIDDEN');
		}
	});

	it('follows a renamed root type under deny', async () => {
		const schema = new GraphQLSchema({
			query: new GraphQLObjectType({
				name: 'Root',
				fields: { open: { type: GraphQLString, resolve: () => 'open' } },
			}),
		});
		const guarded = applyGraphqlPolicy(schema, deny(namedOnly), {
			getClaims: signedIn,
		});
		const result = await run(guarded, '{ open }');
		expect(reasonOf(result.errors?.[0])).toContain('Root.open');
	});

	it('keeps introspection open under deny, for an anonymous caller', async () => {
		const { schema } = fresh();
		const guarded = applyGraphqlPolicy(schema, deny(namedOnly), {
			getClaims: anonymous,
		});
		const result = await run(
			guarded,
			'{ __typename __schema { queryType { name } } }',
		);
		expect(result.errors).toBeUndefined();
		expect(result.data).toEqual({
			__typename: 'Query',
			__schema: { queryType: { name: 'Query' } },
		});
	});

	it('does not mistake a field named like an Object.prototype member for a covered one', async () => {
		const schema = new GraphQLSchema({
			query: new GraphQLObjectType({
				name: 'Query',
				fields: {
					named: { type: GraphQLString, resolve: () => 'named' },
					constructor: { type: GraphQLString, resolve: () => 'ctor' },
				},
			}),
		});
		const rules = { graphql: { Query: { named: { authenticated: true } } } };
		const open = applyGraphqlPolicy(schema, rules as Rules, {
			getClaims: anonymous,
		});
		expect((await run(open, '{ constructor }')).data).toEqual({
			constructor: 'ctor',
		});
		const denied = applyGraphqlPolicy(
			schema,
			deny(rules.graphql as Rules['graphql']),
			{
				getClaims: signedIn,
			},
		);
		const result = await run(denied, '{ constructor }');
		expect(reasonOf(result.errors?.[0])).toContain(
			'No rule matched Query.constructor',
		);
	});

	it('compiles a document with both `unmatched: deny` and a `graphql:` block', () => {
		const { schema } = fresh();
		expect(() =>
			applyGraphqlPolicy(schema, deny(namedOnly), { getClaims: signedIn }),
		).not.toThrow();
	});
});

describe('applyGraphqlPolicy: subscriptions', () => {
	const start = (schema: GraphQLSchema, field: string) =>
		subscribe({
			schema,
			document: parse(`subscription { ${field} }`),
			contextValue: {},
		});

	it('refuses an unmatched subscription before its async iterator is created', async () => {
		const { schema, calls } = fresh();
		const guarded = applyGraphqlPolicy(schema, deny(namedOnly), {
			getClaims: signedIn,
		});
		const result = (await start(guarded, 'open')) as ExecutionResult;
		expect(result.errors?.[0]?.extensions?.['code']).toBe('FORBIDDEN');
		expect(reasonOf(result.errors?.[0])).toContain('Subscription.open');
		expect(Symbol.asyncIterator in result).toBe(false);
		expect(calls.subscribed).toEqual([]);
	});

	it('refuses a subscription whose own rule denies, before it starts', async () => {
		const { schema, calls } = fresh();
		const guarded = applyGraphqlPolicy(
			schema,
			deny({ Subscription: { named: { authorities: [['ADMIN']] } } }, 'allow'),
			{ getClaims: signedIn },
		);
		const result = (await start(guarded, 'named')) as ExecutionResult;
		expect(reasonOf(result.errors?.[0])).toContain('Insufficient authorities');
		expect(calls.subscribed).toEqual([]);
	});

	it('answers an anonymous caller UNAUTHENTICATED, before it starts', async () => {
		const { schema, calls } = fresh();
		const guarded = applyGraphqlPolicy(schema, deny(namedOnly), {
			getClaims: anonymous,
		});
		const result = (await start(guarded, 'named')) as ExecutionResult;
		expect(result.errors?.[0]?.extensions?.['code']).toBe('UNAUTHENTICATED');
		expect(calls.subscribed).toEqual([]);
	});

	it('lets an allowed subscription start and deliver its events', async () => {
		const { schema, calls } = fresh();
		const guarded = applyGraphqlPolicy(schema, deny(namedOnly), {
			getClaims: signedIn,
		});
		const stream = await start(guarded, 'named');
		expect(Symbol.asyncIterator in stream).toBe(true);
		const iterator = (stream as AsyncGenerator<ExecutionResult>)[
			Symbol.asyncIterator
		]();
		const first = await iterator.next();
		expect(first.value).toEqual({ data: { named: 'event' } });
		expect(calls.subscribed).toEqual(['named']);
	});

	it('leaves an uncovered subscription alone when unmatched is not deny', async () => {
		const { schema, calls } = fresh();
		const guarded = applyGraphqlPolicy(schema, deny(namedOnly, 'allow'), {
			getClaims: anonymous,
		});
		const stream = await start(guarded, 'open');
		expect(Symbol.asyncIterator in stream).toBe(true);
		expect(calls.subscribed).toEqual(['open']);
	});
});

describe('applyGraphqlPolicy: subscription resolvers and per-event checks', () => {
	const eventSchema = (
		extra: { subscribe?: boolean } = { subscribe: true },
	) => {
		const calls = { subscribed: 0, fallback: 0 };
		const schema = new GraphQLSchema({
			query: new GraphQLObjectType({
				name: 'Query',
				fields: { x: { type: GraphQLString } },
			}),
			subscription: new GraphQLObjectType({
				name: 'Subscription',
				fields: {
					ticks: {
						type: GraphQLString,
						...(extra.subscribe
							? {
									subscribe: () => {
										calls.subscribed += 1;
										return (async function* () {
											yield { ok: false, ticks: 'late' };
										})();
									},
								}
							: {}),
					},
				},
			}),
		});
		return { schema, calls };
	};

	it('checks each event at resolve with `source` set to the payload', async () => {
		const { schema } = eventSchema();
		const guarded = applyGraphqlPolicy(
			schema,
			{
				graphql: {
					Subscription: {
						ticks: {
							authenticated: true,
							expression: { value: 'source.ok === true' },
						},
					},
				},
			} as Rules,
			{ getClaims: signedIn },
		);
		const stream = await subscribe({
			schema: guarded,
			document: parse('subscription { ticks }'),
			rootValue: { ok: true },
			contextValue: {},
		});
		expect(Symbol.asyncIterator in stream).toBe(true);
		const first = await (stream as AsyncGenerator<ExecutionResult>).next();
		expect(first.value.errors?.[0]?.extensions?.['code']).toBe('FORBIDDEN');
		expect(first.value.data).toEqual({ ticks: null });
	});

	it('guards a field with no `subscribe` around the execution-level subscribeFieldResolver', async () => {
		const { schema } = eventSchema({ subscribe: false });
		const ran: string[] = [];
		const subscribeFieldResolver = () => {
			ran.push('subscribeFieldResolver');
			return (async function* () {
				yield { ticks: 'one' };
			})();
		};
		const rules = {
			graphql: { Subscription: { ticks: { authenticated: true } } },
		} as Rules;
		const allowed = applyGraphqlPolicy(schema, rules, {
			getClaims: signedIn,
			subscribeFieldResolver,
		});
		const stream = await subscribe({
			schema: allowed,
			document: parse('subscription { ticks }'),
			subscribeFieldResolver,
			contextValue: {},
		});
		expect(Symbol.asyncIterator in stream).toBe(true);
		expect(ran).toEqual(['subscribeFieldResolver']);

		const refused = applyGraphqlPolicy(schema, rules, {
			getClaims: anonymous,
			subscribeFieldResolver,
		});
		const result = (await subscribe({
			schema: refused,
			document: parse('subscription { ticks }'),
			subscribeFieldResolver,
			contextValue: {},
		})) as ExecutionResult;
		expect(result.errors?.[0]?.extensions?.['code']).toBe('UNAUTHENTICATED');
		expect(ran).toEqual(['subscribeFieldResolver']);
	});

	it('falls back to the `fieldResolver` option for a field with no resolver', async () => {
		const schema = new GraphQLSchema({
			query: new GraphQLObjectType({
				name: 'Query',
				fields: { x: { type: GraphQLString } },
			}),
		});
		const guarded = applyGraphqlPolicy(
			schema,
			{ graphql: { Query: { x: { authenticated: true } } } } as Rules,
			{ getClaims: signedIn, fieldResolver: () => 'from fieldResolver' },
		);
		expect((await run(guarded, '{ x }')).data).toEqual({
			x: 'from fieldResolver',
		});
	});
});

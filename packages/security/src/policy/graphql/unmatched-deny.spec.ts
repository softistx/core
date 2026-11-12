import { describe, expect, it } from 'bun:test';
import {
	type ExecutionResult,
	GraphQLObjectType,
	GraphQLSchema,
	GraphQLString,
	graphql,
	parse,
	subscribe,
} from 'graphql';
import type { Rules } from '../rules.schema';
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
		expect(result.errors?.[0]?.message).toContain(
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
		expect(result.errors?.[0]?.message).toContain('Mutation.open');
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

	it('leaves a document with no `graphql:` block alone, whatever it says about REST', async () => {
		const { schema, calls } = fresh();
		const rules = { global: { unmatched: 'deny' }, rest: {} } as Rules;
		const guarded = applyGraphqlPolicy(schema, rules, { getClaims: anonymous });
		expect(guarded).toBe(schema);
		await run(guarded, '{ open }');
		expect(calls.resolved).toEqual(['open']);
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
		expect(result.errors?.[0]?.message).toContain('Subscription.open');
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
		expect(result.errors?.[0]?.message).toContain('Insufficient authorities');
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

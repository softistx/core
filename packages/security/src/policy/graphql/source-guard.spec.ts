import { describe, expect, it, spyOn } from 'bun:test';
import { logger } from '@softistx/shared-logging';
import {
	GraphQLNonNull,
	GraphQLObjectType,
	GraphQLSchema,
	GraphQLString,
	parse,
	subscribe,
} from 'graphql';
import { mutableSource } from '../source/mutable-source.fixtures';
import { applyGraphqlPolicy } from './resolvers';
import { buildCountingSchema, run } from './source-guard.fixtures';

const signedIn = () => ({ sub: 'user-1', authorities: ['USER'] });
const code = (r: { errors?: readonly { extensions?: unknown }[] }) =>
	(r.errors?.[0]?.extensions as { code?: string } | undefined)?.code;

const allowNamed = {
	graphql: { Query: { named: { authenticated: true } } },
};
const adminOnly = {
	graphql: { Query: { named: { authorities: [['ADMIN']] } } },
};
const denyUnmatched = {
	global: { unmatched: 'deny' },
	graphql: { Query: { named: { authenticated: true } } },
};

describe('applyGraphqlPolicy over a PolicySource', () => {
	it('swaps the rules without rebuilding the schema', async () => {
		const { schema, calls } = buildCountingSchema();
		const held = mutableSource(allowNamed);
		const guarded = applyGraphqlPolicy(schema, held.source, {
			getClaims: signedIn,
		});
		expect((await run(guarded, '{ named }')).data).toEqual({ named: 'named' });
		held.set(adminOnly);
		const refused = await run(guarded, '{ named }');
		expect(code(refused)).toBe('FORBIDDEN');
		expect(calls.resolved).toEqual(['named']);
		held.set(allowNamed);
		expect((await run(guarded, '{ named }')).errors).toBeUndefined();
	});

	it('fails closed with SERVICE_UNAVAILABLE while the source holds none', async () => {
		const { schema, calls } = buildCountingSchema();
		const held = mutableSource(null);
		const guarded = applyGraphqlPolicy(schema, held.source, {
			getClaims: signedIn,
		});
		for (const query of ['{ named }', '{ open }', '{ note { title } }']) {
			const result = await run(guarded, query);
			expect(code(result)).toBe('SERVICE_UNAVAILABLE');
		}
		expect(calls.resolved).toEqual([]);
		held.set(allowNamed);
		expect((await run(guarded, '{ named }')).errors).toBeUndefined();
	});

	it('fails closed once the source withdraws its policy', async () => {
		const { schema, calls } = buildCountingSchema();
		const held = mutableSource(allowNamed);
		const guarded = applyGraphqlPolicy(schema, held.source, {
			getClaims: signedIn,
		});
		expect((await run(guarded, '{ named }')).errors).toBeUndefined();
		held.set(null);
		expect(code(await run(guarded, '{ named }'))).toBe('SERVICE_UNAVAILABLE');
		expect(calls.resolved).toEqual(['named']);
	});

	it('leaves introspection and unnamed fields open under a held policy', async () => {
		const { schema } = buildCountingSchema();
		const guarded = applyGraphqlPolicy(
			schema,
			mutableSource(allowNamed).source,
			{ getClaims: signedIn },
		);
		expect((await run(guarded, '{ open }')).data).toEqual({ open: 'open' });
		const intro = await run(guarded, '{ __schema { queryType { name } } }');
		expect(intro.errors).toBeUndefined();
	});

	it('denies uncovered root fields under unmatched: deny, as the rules change', async () => {
		const { schema, calls } = buildCountingSchema();
		const held = mutableSource(allowNamed);
		const guarded = applyGraphqlPolicy(schema, held.source, {
			getClaims: signedIn,
		});
		expect((await run(guarded, '{ open }')).errors).toBeUndefined();
		held.set(denyUnmatched);
		expect(code(await run(guarded, '{ open }'))).toBe('FORBIDDEN');
		expect((await run(guarded, '{ named }')).errors).toBeUndefined();
		expect(calls.resolved).toEqual(['open', 'named']);
	});

	it('checks a subscription field in source mode, before its iterator exists', async () => {
		const { schema, calls } = buildCountingSchema();
		const held = mutableSource({});
		const guarded = applyGraphqlPolicy(schema, held.source, {
			getClaims: signedIn,
		});
		const open = () =>
			subscribe({
				schema: guarded,
				document: parse('subscription { open }'),
				contextValue: {},
			});
		// No rule yet: the subscription is not named, so it runs.
		const stream = await open();
		expect('next' in stream).toBe(true);
		if ('return' in stream) await stream.return(undefined);
		expect(calls.subscribed).toEqual(['open']);

		held.set({
			graphql: { Subscription: { open: { authorities: [['ADMIN']] } } },
		});
		const refused = await open();
		expect('errors' in refused && code(refused as never)).toBe('FORBIDDEN');
		expect(calls.subscribed).toEqual(['open']);

		held.set(null);
		const unavailable = await open();
		expect('errors' in unavailable && code(unavailable as never)).toBe(
			'SERVICE_UNAVAILABLE',
		);
		expect(calls.subscribed).toEqual(['open']);
	});
});

describe('applyGraphqlPolicy over a PolicySource: open streams', () => {
	const eventOf = async (stream: AsyncIterableIterator<unknown>) =>
		(await stream.next()) as IteratorResult<{
			data?: Record<string, string>;
			errors?: { extensions?: unknown }[];
		}>;

	it('refuses an open stream per event after a swap, then after a withdrawal', async () => {
		const { schema } = buildCountingSchema();
		const held = mutableSource({});
		const guarded = applyGraphqlPolicy(schema, held.source, {
			getClaims: signedIn,
		});
		const stream = (await subscribe({
			schema: guarded,
			document: parse('subscription { open }'),
			contextValue: {},
		})) as AsyncIterableIterator<unknown>;
		try {
			const first = await eventOf(stream);
			expect(first.value.data).toEqual({ open: 'event-0' });

			held.set({
				graphql: { Subscription: { open: { authorities: [['ADMIN']] } } },
			});
			const swapped = await eventOf(stream);
			expect(code({ errors: swapped.value.errors ?? [] })).toBe('FORBIDDEN');

			held.set(null);
			const withdrawn = await eventOf(stream);
			expect(code({ errors: withdrawn.value.errors ?? [] })).toBe(
				'SERVICE_UNAVAILABLE',
			);
		} finally {
			await stream.return?.();
		}
	});
});

describe('applyGraphqlPolicy over a PolicySource: nested and non-null fields', () => {
	it('refuses a nested field a rule names after wrapping, and resolves its parent', async () => {
		const { schema } = buildCountingSchema();
		const held = mutableSource({
			graphql: { Query: { note: { public: true } } },
		});
		const guarded = applyGraphqlPolicy(schema, held.source, {
			getClaims: signedIn,
		});
		expect((await run(guarded, '{ note { title } }')).errors).toBeUndefined();
		held.set({
			graphql: {
				Query: { note: { public: true } },
				Note: { title: { authorities: [['ADMIN']] } },
			},
		});
		const result = await run(guarded, '{ note { title } }');
		expect(code(result)).toBe('FORBIDDEN');
		expect(result.data).toEqual({ note: { title: null } });
	});

	it('resolves an unnamed nested field under unmatched: deny', async () => {
		const { schema } = buildCountingSchema();
		const guarded = applyGraphqlPolicy(
			schema,
			mutableSource({
				global: { unmatched: 'deny' },
				graphql: { Query: { note: { public: true } } },
			}).source,
			{ getClaims: signedIn },
		);
		const result = await run(guarded, '{ note { title } }');
		expect(result.errors).toBeUndefined();
		expect(result.data).toEqual({ note: { title: 'a title' } });
	});

	it('answers UNAUTHENTICATED to an anonymous caller under unmatched: deny', async () => {
		const { schema } = buildCountingSchema();
		const guarded = applyGraphqlPolicy(
			schema,
			mutableSource(denyUnmatched).source,
			{ getClaims: () => ({ sub: '' }) },
		);
		expect(code(await run(guarded, '{ open }'))).toBe('UNAUTHENTICATED');
	});

	it('does not throw NonNullRuleFieldError at wrap time, and nulls the parent on a denial', async () => {
		const nonNull = new GraphQLSchema({
			query: new GraphQLObjectType({
				name: 'Query',
				fields: {
					secret: {
						type: new GraphQLNonNull(GraphQLString),
						resolve: () => 'x',
					},
				},
			}),
		});
		const rules = {
			graphql: { Query: { secret: { authorities: [['ADMIN']] } } },
		};
		const wrap = () =>
			applyGraphqlPolicy(nonNull, mutableSource(rules).source, {
				getClaims: signedIn,
			});
		expect(wrap).not.toThrow();
		const result = await run(wrap(), '{ secret }');
		expect(code(result)).toBe('FORBIDDEN');
		expect(result.data).toBeNull();
	});
});

describe('applyGraphqlPolicy over raw rules (unchanged)', () => {
	it('returns the schema itself when nothing would be guarded', () => {
		const { schema } = buildCountingSchema();
		expect(applyGraphqlPolicy(schema, {}, { getClaims: signedIn })).toBe(
			schema,
		);
	});

	it('still compiles once and guards only named fields', async () => {
		const { schema, calls } = buildCountingSchema();
		const guarded = applyGraphqlPolicy(schema, adminOnly, {
			getClaims: signedIn,
		});
		expect(code(await run(guarded, '{ named }'))).toBe('FORBIDDEN');
		expect((await run(guarded, '{ open }')).data).toEqual({ open: 'open' });
		expect(calls.resolved).toEqual(['open']);
	});
});

describe('applyGraphqlPolicy over a PolicySource: outage and options', () => {
	it('answers SERVICE_UNAVAILABLE with http 503, like shared-graphql', async () => {
		const { schema } = buildCountingSchema();
		const guarded = applyGraphqlPolicy(schema, mutableSource(null).source, {
			getClaims: signedIn,
		});
		const result = await run(guarded, '{ named }');
		expect(result.errors?.[0]?.extensions).toMatchObject({
			code: 'SERVICE_UNAVAILABLE',
			http: { status: 503 },
		});
	});

	it('throws for an unbranded { current, subscribe } instead of allowing everything', () => {
		const { schema } = buildCountingSchema();
		const lookalike = { current: () => null, subscribe: () => () => {} };
		expect(() =>
			applyGraphqlPolicy(schema, lookalike, { getClaims: signedIn }),
		).toThrow('not a valid PolicySource');
	});

	it('logs the outage once per withdrawal, not once per call', async () => {
		const { schema } = buildCountingSchema();
		const held = mutableSource(allowNamed);
		const guarded = applyGraphqlPolicy(schema, held.source, {
			getClaims: signedIn,
		});
		const spy = spyOn(logger, 'error').mockImplementation(
			(() => logger) as never,
		);
		try {
			held.set(null);
			for (let i = 0; i < 3; i++) await run(guarded, '{ named open }');
			expect(spy).toHaveBeenCalledTimes(1);
			held.set(allowNamed);
			await run(guarded, '{ named }');
			held.set(null);
			await run(guarded, '{ named }');
			expect(spy).toHaveBeenCalledTimes(2);
		} finally {
			spy.mockRestore();
		}
	});

	it('warns that strict is skipped in source mode, only when it is passed as true', () => {
		const { schema } = buildCountingSchema();
		const spy = spyOn(logger, 'warn').mockImplementation(
			(() => logger) as never,
		);
		try {
			const source = mutableSource(allowNamed).source;
			applyGraphqlPolicy(schema, source, { getClaims: signedIn });
			applyGraphqlPolicy(schema, source, {
				getClaims: signedIn,
				strict: false,
			});
			expect(spy).not.toHaveBeenCalled();
			applyGraphqlPolicy(schema, source, {
				getClaims: signedIn,
				strict: true,
			});
			expect(spy).toHaveBeenCalledTimes(1);
		} finally {
			spy.mockRestore();
		}
	});

	it('uses fieldResolver and subscribeFieldResolver for fields without their own', async () => {
		const schema = new GraphQLSchema({
			query: new GraphQLObjectType({
				name: 'Query',
				fields: { plain: { type: GraphQLString } },
			}),
			subscription: new GraphQLObjectType({
				name: 'Subscription',
				fields: { plain: { type: GraphQLString } },
			}),
		});
		const held = mutableSource({
			graphql: {
				Query: { plain: { authenticated: true } },
				Subscription: { plain: { authenticated: true } },
			},
		});
		const guarded = applyGraphqlPolicy(schema, held.source, {
			getClaims: signedIn,
			fieldResolver: () => 'from-field-resolver',
			subscribeFieldResolver: () =>
				(async function* () {
					yield { plain: 'from-subscribe-resolver' };
				})(),
		});
		expect((await run(guarded, '{ plain }')).data).toEqual({
			plain: 'from-field-resolver',
		});
		const stream = await subscribe({
			schema: guarded,
			document: parse('subscription { plain }'),
			contextValue: {},
		});
		if (!('next' in stream)) throw new Error('expected a stream');
		const first = await stream.next();
		expect(first.value).toEqual({ data: { plain: 'from-field-resolver' } });
		await stream.return(undefined);

		held.set(null);
		expect(code(await run(guarded, '{ plain }'))).toBe('SERVICE_UNAVAILABLE');
	});
});

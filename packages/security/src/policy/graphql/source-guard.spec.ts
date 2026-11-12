import { describe, expect, it } from 'bun:test';
import { parse, subscribe } from 'graphql';
import { mutableSource } from '../source/mutable-source.fixture';
import { applyGraphqlPolicy } from './resolvers';
import { buildCountingSchema, run } from './source-guard.fixture';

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

	it('fails closed with UNAVAILABLE while the source holds none', async () => {
		const { schema, calls } = buildCountingSchema();
		const held = mutableSource(null);
		const guarded = applyGraphqlPolicy(schema, held.source, {
			getClaims: signedIn,
		});
		for (const query of ['{ named }', '{ open }', '{ note { title } }']) {
			const result = await run(guarded, query);
			expect(code(result)).toBe('UNAVAILABLE');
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
		expect(code(await run(guarded, '{ named }'))).toBe('UNAVAILABLE');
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
			'UNAVAILABLE',
		);
		expect(calls.subscribed).toEqual(['open']);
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

import { describe, expect, it } from 'bun:test';
import {
	GraphQLID,
	GraphQLList,
	GraphQLObjectType,
	GraphQLSchema,
	GraphQLString,
} from 'graphql';
import { mutableSource } from '../source/mutable-source.fixture';
import { applyGraphqlPolicy } from './resolvers';
import { run } from './source-guard.fixture';

/**
 * Benchmark gate for source mode, which wraps every field.
 *
 * A 10 000-node list (3 fields each, so 30 000 wrapped field resolutions) is
 * resolved bare and through the source guard, 7 rounds each, interleaved; the
 * medians are compared. The budget is RELATIVE (guarded / bare), never an
 * absolute time, so a slow or busy machine does not flip it: the guarded run
 * must stay within `BUDGET` times the bare one. Unnamed fields cost one
 * `source.current()` and one own-property lookup and no promise.
 */
const NODES = 10_000;
const ROUNDS = 7;
const BUDGET = 3;

type Row = { id: string; name: string; note: string };
const item = new GraphQLObjectType<Row>({
	name: 'Item',
	fields: {
		id: { type: GraphQLID, resolve: (n) => n.id },
		name: { type: GraphQLString, resolve: (n) => n.name },
		note: { type: GraphQLString, resolve: (n) => n.note },
	},
});
const nodes: Row[] = Array.from({ length: NODES }, (_, i) => ({
	id: String(i),
	name: `n${i}`,
	note: 'x',
}));
const schema = new GraphQLSchema({
	query: new GraphQLObjectType({
		name: 'Query',
		fields: { items: { type: new GraphQLList(item), resolve: () => nodes } },
	}),
});
const query = '{ items { id name note } }';
const median = (xs: number[]) =>
	[...xs].sort((a, b) => a - b)[xs.length >> 1] ?? 0;

async function timed(target: GraphQLSchema) {
	const start = performance.now();
	const result = await run(target, query);
	const elapsed = performance.now() - start;
	expect(result.errors).toBeUndefined();
	expect((result.data as { items: unknown[] }).items).toHaveLength(NODES);
	return elapsed;
}

describe('source mode wrapping overhead', () => {
	it(`stays within ${BUDGET}x of the unguarded schema on a ${NODES}-node list`, async () => {
		const held = mutableSource({
			graphql: { Query: { items: { authenticated: true } } },
		});
		const guarded = applyGraphqlPolicy(schema, held.source, {
			getClaims: () => ({ sub: 'u', authorities: [] }),
		});
		await timed(schema);
		await timed(guarded);
		const bare: number[] = [];
		const wrapped: number[] = [];
		for (let i = 0; i < ROUNDS; i++) {
			bare.push(await timed(schema));
			wrapped.push(await timed(guarded));
		}
		const ratio = median(wrapped) / median(bare);
		console.log(
			`source guard: bare ${median(bare).toFixed(1)} ms, guarded ${median(wrapped).toFixed(1)} ms, ratio ${ratio.toFixed(2)} (budget ${BUDGET})`,
		);
		expect(ratio).toBeLessThan(BUDGET);
	}, 60_000);
});

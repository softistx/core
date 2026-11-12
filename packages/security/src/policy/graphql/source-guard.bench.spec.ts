import { describe, expect, it } from 'bun:test';
import {
	GraphQLID,
	GraphQLList,
	GraphQLObjectType,
	GraphQLSchema,
	GraphQLString,
} from 'graphql';
import { boot } from '../remote/harness.fixtures';
import { createPublisher } from '../remote/publisher.fixtures';
import { applyGraphqlPolicy } from './resolvers';
import { run } from './source-guard.fixtures';

/**
 * Benchmark gate for source mode, which wraps every field. It runs only with
 * `SECURITY_BENCH=1 bun test src/policy/graphql/source-guard.bench.spec.ts`,
 * so timing never flakes the unit suite.
 *
 * The source is a real `remotePolicy()` booted from the fixture publisher, so
 * each field pays for `current()` as production does (expiry check included).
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

const bench = process.env['SECURITY_BENCH'] === '1' ? describe : describe.skip;

bench('source mode wrapping overhead', () => {
	it(`stays within ${BUDGET}x of the unguarded schema on a ${NODES}-node list`, async () => {
		const publisher = await createPublisher();
		const jws = await publisher.sign({
			ver: 1,
			rules: { graphql: { Query: { items: { authenticated: true } } } },
		});
		publisher.state.body = jws;
		publisher.state.etag = '"v1"';
		const { policy } = boot(publisher, {});
		await policy.ready;
		expect(policy.current()).not.toBeNull();
		const guarded = applyGraphqlPolicy(schema, policy, {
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

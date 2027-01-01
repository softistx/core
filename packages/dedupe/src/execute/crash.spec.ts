import { describe, expect, test } from 'bun:test';
import type { Memory } from '../testing/memory';
import { Crash, crashingAt } from './crash.fixtures';
import { createMergeExecutor } from './executor';
import { type Contact, merger, seed, world } from './world.fixtures';

const dying = (memory: Memory<Contact>, at: number) =>
	createMergeExecutor(merger, crashingAt(memory, at), { leaseMs: 1000 });

const entryOfA = async (memory: Memory<Contact>) =>
	(await memory.ports.journal.list('a'))[0];

const journalled = async (memory: Memory<Contact>) => {
	const entry = await entryOfA(memory);
	return entry && { status: entry.status, moved: entry.moved };
};

/** How many writes a whole merge and a whole undo make. */
const count = async () => {
	const { memory, executor, merge } = world();
	const { mergeId } = await merge('a', 'b');
	const merging = memory.writes();
	const merged = memory.dump();
	await executor.undo(mergeId, { apply: true });
	return { merging, undoing: memory.writes() - merging, merged };
};

const { merging, undoing, merged } = await count();
const original = seed().dump();
const steps = (total: number) => Array.from({ length: total }, (_, at) => at);

/** Brings a merge that died at a write to its end, as a new process would. */
const finish = async (memory: Memory<Contact>) => {
	const { executor, merge } = world(memory);
	const entry = await entryOfA(memory);
	if (entry) await executor.resume(entry.id);
	else await merge('a', 'b');
};

describe('a crash between any two writes', () => {
	test('the loops cover every write of a merge and of an undo', () => {
		expect(merging).toBeGreaterThan(10);
		expect(undoing).toBeGreaterThan(8);
	});

	test.each(steps(merging))('of a merge, before write %i', async (at) => {
		const memory = seed();
		const plan = await world(memory).plan('a', 'b', { keep: 'a' });
		const run = dying(memory, at).execute(plan, { apply: true });
		// The last write is the release of the lease, whose failure is ignored.
		if (at < merging - 1) await expect(run).rejects.toBeInstanceOf(Crash);
		else await run;
		memory.advance(1001);
		await finish(memory);
		expect(memory.dump()).toEqual(merged);
		expect(await journalled(memory)).toEqual({
			status: 'merged',
			moved: { orders: ['o2', 'o3'], notes: ['n1'] },
		});
	});

	test.each(steps(merging))(
		'of a merge, before write %i, then undone unfinished',
		async (at) => {
			const memory = seed();
			const plan = await world(memory).plan('a', 'b', { keep: 'a' });
			await dying(memory, at)
				.execute(plan, { apply: true })
				.catch(() => undefined);
			memory.advance(1001);
			const entry = await entryOfA(memory);
			if (entry) await world(memory).executor.undo(entry.id, { apply: true });
			expect(memory.dump()).toEqual(original);
		},
	);

	test.each(steps(undoing))('of an undo, before write %i', async (at) => {
		const memory = seed();
		const { mergeId } = await world(memory).merge('a', 'b');
		await dying(memory, at)
			.undo(mergeId, { apply: true })
			.catch(() => undefined);
		memory.advance(1001);
		const { executor } = world(memory);
		const resumed = await executor.resume(mergeId);
		// Died before the undo was written down: it is still a merge.
		if (resumed.action === 'merge')
			await executor.undo(mergeId, { apply: true });
		expect(memory.dump()).toEqual(original);
		expect(await journalled(memory)).toMatchObject({ status: 'undone' });
	});

	test('the lease of a dead process holds until it expires', async () => {
		const memory = seed();
		const plan = await world(memory).plan('a', 'b', { keep: 'a' });
		await dying(memory, 4)
			.execute(plan, { apply: true })
			.catch(() => undefined);
		const { executor } = world(memory);
		const entry = await entryOfA(memory);
		await expect(executor.resume(entry?.id ?? '')).rejects.toMatchObject({
			code: 'LEASE_HELD',
		});
	});

	test('an unfinished merge blocks both records', async () => {
		const memory = seed();
		const plan = await world(memory).plan('a', 'b', { keep: 'a' });
		await dying(memory, 4)
			.execute(plan, { apply: true })
			.catch(() => undefined);
		memory.advance(1001);
		const { executor, merge } = world(memory);
		const entry = await entryOfA(memory);
		await expect(merge('a', 'c')).rejects.toMatchObject({
			code: 'MERGE_UNFINISHED',
			mergeId: entry?.id,
		});
		await executor.resume(entry?.id ?? '');
		await expect(executor.execute(plan)).rejects.toMatchObject({
			code: 'RECORD_CLOSED',
		});
	});
});

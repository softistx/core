import { describe, expect, test } from 'bun:test';
import { createMergeExecutor } from './executor';
import { type Contact, merger, records, seed, world } from './world.fixtures';

describe('execute', () => {
	test('is a dry run by default and writes nothing', async () => {
		const { memory, executor, plan } = world();
		const before = memory.dump();
		const report = await executor.execute(await plan('a', 'b', { keep: 'a' }));
		expect(report).toEqual({
			action: 'merge',
			dryRun: true,
			keptId: 'a',
			closedId: 'b',
			fields: ['phone', 'since', 'note'],
			references: { orders: 2, notes: 1 },
			later: [],
		});
		expect(memory.writes()).toBe(0);
		expect(memory.dump()).toEqual(before);
	});

	test('moves the references, fills the record and closes the other', async () => {
		const { memory, merge } = world();
		const report = await merge('a', 'b');
		expect(report).toMatchObject({
			dryRun: false,
			references: { orders: 2, notes: 1 },
		});
		const { records: after, references } = memory.dump();
		expect(after['a']?.record).toEqual({
			id: 'a',
			name: 'Sam',
			email: 'sam@example.com',
			phone: '0612345678',
			since: new Date('2020-01-02'),
			note: 'b',
		});
		expect(after['b']).toEqual({
			record: records()['b'] as Contact,
			mergedInto: 'a',
		});
		expect(references).toEqual({
			orders: { o1: 'a', o2: 'a', o3: 'a' },
			notes: { n1: 'a', n2: 'c' },
		});
	});

	test('writes the chosen value of a conflict', async () => {
		const { memory, executor, plan } = world();
		await executor.execute(
			await plan('a', 'b', { keep: 'a', take: { name: 'b' } }),
			{ apply: true },
		);
		expect(memory.dump().records['a']?.record.name).toBe('Samuel');
	});

	test('refuses a refused plan, even one edited by hand', async () => {
		const { memory, executor, plan } = world();
		memory.edit('b', (record) => {
			record.locked = true;
		});
		const refused = await plan('a', 'b');
		expect(refused.refusals).toEqual(['LOCKED']);
		for (const apply of [false, true])
			await expect(
				executor.execute({ ...refused, refusals: [] }, { apply }),
			).rejects.toMatchObject({ code: 'REFUSED', refusals: ['LOCKED'] });
		expect(await memory.ports.journal.list('a')).toEqual([]);
	});

	test('stops on a record changed since it was planned', async () => {
		const { memory, executor, plan } = world();
		const stale = await plan('a', 'b');
		memory.edit('b', (record) => {
			record.email = 'other@example.com';
		});
		const before = memory.dump();
		const run = executor.execute(stale, { apply: true });
		await expect(run).rejects.toMatchObject({ code: 'STALE_PLAN' });
		await expect(run).rejects.not.toThrow('example.com');
		expect(memory.dump()).toEqual(before);
	});

	test('refuses a closed or a missing record', async () => {
		const { executor, plan, merge } = world();
		const other = await plan('b', 'c');
		await merge('a', 'b');
		await expect(executor.execute(other)).rejects.toMatchObject({
			code: 'RECORD_CLOSED',
		});
		await expect(
			executor.execute({ ...other, keptId: 'z' }),
		).rejects.toMatchObject({ code: 'RECORD_NOT_FOUND' });
	});

	test('two merges of one record never overlap', async () => {
		const { memory, executor, plan } = world();
		const plans = [
			await plan('a', 'b', { keep: 'a' }),
			await plan('a', 'c', { keep: 'a' }),
		];
		const results = await Promise.allSettled(
			plans.map((one) => executor.execute(one, { apply: true })),
		);
		expect(results.map((result) => result.status).sort()).toEqual([
			'fulfilled',
			'rejected',
		]);
		expect(
			results.find((result) => result.status === 'rejected'),
		).toMatchObject({ reason: { code: 'LEASE_HELD' } });
		expect(await memory.ports.journal.list('a')).toHaveLength(1);
	});

	test('checks its ports and options when made', () => {
		const { ports } = seed();
		expect(() => createMergeExecutor(merger, ports, { leaseMs: 0 })).toThrow(
			'leaseMs',
		);
		expect(() =>
			createMergeExecutor(merger, {
				...ports,
				references: [...ports.references, ...ports.references],
			}),
		).toThrow('one source per kind');
		expect(createMergeExecutor(merger, ports)).toBeDefined();
	});

	test('names a merge the journal does not have', async () => {
		const { executor } = world();
		for (const run of [
			executor.undo('none'),
			executor.undo('none', { apply: true }),
			executor.resume('none'),
		])
			await expect(run).rejects.toMatchObject({ code: 'MERGE_NOT_FOUND' });
	});
});

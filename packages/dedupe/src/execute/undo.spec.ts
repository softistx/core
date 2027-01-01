import { describe, expect, test } from 'bun:test';
import { type Contact, records, world } from './world.fixtures';

describe('undo', () => {
	test('gives back both records and every reference', async () => {
		const { memory, executor, merge } = world();
		const before = memory.dump();
		const { mergeId } = await merge('a', 'b');
		memory.advance(1000 * 60 * 60 * 24 * 365 * 10);
		const report = await executor.undo(mergeId, { apply: true });
		expect(report).toMatchObject({
			dryRun: false,
			fields: ['phone', 'since', 'note'],
			references: { orders: 2, notes: 1 },
			later: [],
		});
		expect(memory.dump()).toEqual(before);
		expect(memory.dump().records['a']?.record).toStrictEqual(
			records()['a'] as Contact,
		);
		// Asked again, it answers the same and writes nothing more.
		expect(await executor.undo(mergeId, { apply: true })).toEqual(report);
		expect(await executor.undo(mergeId)).toEqual({ ...report, dryRun: true });
		expect(await executor.resume(mergeId)).toEqual(report);
	});

	test('is a dry run by default and writes nothing', async () => {
		const { memory, executor, merge } = world();
		const { mergeId } = await merge('a', 'b');
		const merged = memory.dump();
		const writes = memory.writes();
		expect(await executor.undo(mergeId)).toMatchObject({
			dryRun: true,
			fields: ['phone', 'since', 'note'],
		});
		expect(memory.writes()).toBe(writes);
		expect(memory.dump()).toEqual(merged);
	});

	test('keeps what happened since, and lists it', async () => {
		const { memory, executor, merge } = world();
		const { mergeId } = await merge('a', 'b');
		memory.edit('a', (record) => {
			record.phone = '0700000000';
			record.name = 'Sammy';
		});
		memory.edit('b', (record) => {
			record.note = 'edited while closed';
		});
		memory.refer('orders', 'o9', 'a');
		memory.refer('orders', 'o3', 'c');
		const report = await executor.undo(mergeId, { apply: true });
		expect(report.later).toEqual([
			{ type: 'field', record: 'kept', field: 'name' },
			{ type: 'field', record: 'kept', field: 'phone' },
			{ type: 'field', record: 'closed', field: 'note' },
			{ type: 'reference', kind: 'orders', id: 'o9' },
		]);
		expect(report.fields).toEqual(['since', 'note']);
		const { records: after, references } = memory.dump();
		expect(after['a']?.record).toMatchObject({
			name: 'Sammy',
			phone: '0700000000',
		});
		expect(after['a']?.record.since).toBeUndefined();
		expect(references['orders']).toEqual({
			o1: 'a',
			o2: 'b',
			o3: 'c',
			o9: 'a',
		});
	});

	test('a chain is undone in reverse order only', async () => {
		const { memory, executor, merge } = world();
		const before = memory.dump();
		const first = await merge('a', 'b');
		const second = await merge('c', 'a');
		for (const apply of [false, true])
			await expect(
				executor.undo(first.mergeId, { apply }),
			).rejects.toMatchObject({
				code: 'UNDO_OUT_OF_ORDER',
				mergeId: second.mergeId,
			});
		await executor.undo(second.mergeId ?? '', { apply: true });
		await executor.undo(first.mergeId, { apply: true });
		expect(memory.dump()).toEqual(before);
	});

	test('two merges into one record that wrote one field too', async () => {
		const { memory, executor, plan, merge } = world();
		const before = memory.dump();
		const first = await merge('a', 'b');
		const second = await executor.execute(
			await plan('a', 'c', { keep: 'a', take: { note: 'c' } }),
			{ apply: true },
		);
		await expect(
			executor.undo(first.mergeId, { apply: true }),
		).rejects.toMatchObject({
			code: 'UNDO_OUT_OF_ORDER',
			mergeId: second.mergeId,
		});
		await executor.undo(second.mergeId ?? '', { apply: true });
		await executor.undo(first.mergeId, { apply: true });
		expect(memory.dump()).toEqual(before);
	});

	test('two merges into one record that wrote different fields go in any order', async () => {
		const { memory, executor, merge } = world();
		const before = memory.dump();
		const first = await merge('a', 'b');
		const second = await merge('a', 'c');
		await executor.undo(first.mergeId, { apply: true });
		await executor.undo(second.mergeId ?? '', { apply: true });
		expect(memory.dump()).toEqual(before);
	});

	test('two undos of one merge never overlap', async () => {
		const { executor, merge } = world();
		const { mergeId } = await merge('a', 'b');
		const results = await Promise.allSettled([
			executor.undo(mergeId, { apply: true }),
			executor.undo(mergeId, { apply: true }),
		]);
		expect(results.map((result) => result.status).sort()).toEqual([
			'fulfilled',
			'rejected',
		]);
	});
});

import { describe, expect, test } from 'bun:test';
import { createMergeExecutor } from './executor';
import { refusing } from './refusing.fixtures';
import { merger, world } from './world.fixtures';

const clean = async () => {
	const { memory, merge } = world();
	await merge('a', 'b');
	return memory.dump();
};

describe('an edit between the read and the write', () => {
	test('of a merge survives, the other fields are written', async () => {
		const { memory, plan } = world();
		const ports = refusing(memory, 1, () =>
			memory.edit('a', (record) => {
				record.phone = '0700000000';
				record.name = 'Sammy';
			}),
		);
		const report = await createMergeExecutor(merger, ports).execute(
			await plan('a', 'b', { keep: 'a' }),
			{ apply: true },
		);
		expect(memory.dump().records['a']?.record).toMatchObject({
			name: 'Sammy',
			phone: '0700000000',
			note: 'b',
		});
		expect(report.fields).toEqual(['since', 'note']);
		expect(report.later).toEqual([
			{ type: 'field', record: 'kept', field: 'name' },
			{ type: 'field', record: 'kept', field: 'phone' },
		]);
		// Asked again, the journal answers the same.
		expect(
			await createMergeExecutor(merger, ports).resume(report.mergeId ?? ''),
		).toEqual(report);
	});

	test('of an undo survives, the other fields are restored', async () => {
		const { memory, merge } = world();
		const { mergeId } = await merge('a', 'b');
		const ports = refusing(memory, 1, () =>
			memory.edit('a', (record) => {
				record.phone = '0700000000';
			}),
		);
		const report = await createMergeExecutor(merger, ports).undo(mergeId, {
			apply: true,
		});
		const kept = memory.dump().records['a']?.record;
		expect(kept?.phone).toBe('0700000000');
		expect(kept?.note).toBeUndefined();
		expect(report.fields).toEqual(['since', 'note']);
		expect(report.later).toEqual([
			{ type: 'field', record: 'kept', field: 'phone' },
		]);
	});

	test('of the closed record before it is closed is listed', async () => {
		const { memory, plan } = world();
		const { store } = memory.ports;
		const executor = createMergeExecutor(merger, {
			...memory.ports,
			store: {
				...store,
				close: async (id, keptId) => {
					memory.edit('b', (record) => {
						record.note = 'edited';
					});
					await store.close(id, keptId);
				},
			},
		});
		const report = await executor.execute(await plan('a', 'b', { keep: 'a' }), {
			apply: true,
		});
		expect(memory.dump().records['a']?.record.note).toBe('b');
		expect(report.later).toEqual([
			{ type: 'field', record: 'closed', field: 'note' },
		]);
	});
});

describe('a record that keeps changing', () => {
	test('stops a merge after five refusals, and resume ends it', async () => {
		const { memory, plan, executor } = world();
		const refused = refusing(memory, 5);
		let tries = 0;
		const ports = {
			...refused,
			store: {
				...refused.store,
				write: async (
					...args: Parameters<typeof refused.store.write>
				): Promise<boolean> => {
					tries += 1;
					return refused.store.write(...args);
				},
			},
		};
		const run = createMergeExecutor(merger, ports).execute(
			await plan('a', 'b', { keep: 'a' }),
			{ apply: true },
		);
		await expect(run).rejects.toMatchObject({ code: 'RECORD_BUSY' });
		expect(tries).toBe(5);
		const [entry] = await memory.ports.journal.list('a');
		await expect(run).rejects.toMatchObject({ mergeId: entry?.id });
		await executor.resume(entry?.id ?? '');
		expect(memory.dump()).toEqual(await clean());
	});

	test('stops an undo the same way', async () => {
		const { memory, merge, executor } = world();
		const before = memory.dump();
		const { mergeId } = await merge('a', 'b');
		const ports = refusing(memory, 5);
		await expect(
			createMergeExecutor(merger, ports).undo(mergeId, { apply: true }),
		).rejects.toMatchObject({ code: 'RECORD_BUSY', mergeId });
		await executor.resume(mergeId);
		expect(memory.dump()).toEqual(before);
	});

	test('is written at the fifth try', async () => {
		const { memory, plan } = world();
		await createMergeExecutor(merger, refusing(memory, 4)).execute(
			await plan('a', 'b', { keep: 'a' }),
			{ apply: true },
		);
		expect(memory.dump()).toEqual(await clean());
	});
});

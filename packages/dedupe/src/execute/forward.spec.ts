import { describe, expect, test } from 'bun:test';
import { world } from './world.fixtures';

describe('runForward', () => {
	test('moves what reached the closed record before a resume too', async () => {
		const { memory, executor, merge, entry } = world();
		const { mergeId } = await merge('a', 'b');
		const found = await entry(mergeId);
		await memory.ports.journal.save({ ...found, status: 'merging' });
		memory.refer('orders', 'late', 'b');
		await executor.resume(mergeId);
		expect(memory.dump().references['orders']?.['late']).toBe('a');
		const after = await memory.ports.journal.get(mergeId);
		expect(after?.moved['orders']).toEqual(['o2', 'o3', 'late']);
	});

	test('does not overwrite a field edited while the merge was stopped', async () => {
		const { memory, executor, merge, entry } = world();
		const { mergeId } = await merge('a', 'b');
		const found = await entry(mergeId);
		await memory.ports.journal.save({ ...found, status: 'merging' });
		memory.edit('a', (record) => {
			record.note = 'by hand';
		});
		await executor.resume(mergeId);
		expect(memory.dump().records['a']?.record.note).toBe('by hand');
	});
});

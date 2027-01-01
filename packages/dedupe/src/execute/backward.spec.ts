import { describe, expect, test } from 'bun:test';
import { createMergeExecutor } from './executor';
import { merger, world } from './world.fixtures';

describe('runBackward', () => {
	test('writes nothing when a source the journal names is missing', async () => {
		const { memory, merge } = world();
		const { mergeId } = await merge('a', 'b');
		const merged = memory.dump();
		const without = createMergeExecutor(merger, {
			...memory.ports,
			references: [],
		});
		await expect(without.undo(mergeId, { apply: true })).rejects.toMatchObject({
			code: 'UNKNOWN_REFERENCE_KIND',
		});
		expect(memory.dump()).toEqual(merged);
		expect((await memory.ports.journal.get(mergeId))?.status).toBe('merged');
	});
});

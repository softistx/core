import { describe, expect, test } from 'bun:test';
import { requireNoneUnfinished } from './checks';
import { world } from './world.fixtures';

describe('requireNoneUnfinished', () => {
	test('lets the merge being worked on through', async () => {
		const { context, memory, merge, entry } = world();
		const { mergeId } = await merge('a', 'b');
		const found = await entry(mergeId);
		await memory.ports.journal.save({ ...found, status: 'merging' });
		await expect(requireNoneUnfinished(context, ['a'])).rejects.toMatchObject({
			code: 'MERGE_UNFINISHED',
		});
		await expect(
			requireNoneUnfinished(context, ['a', 'b'], mergeId),
		).resolves.toBeUndefined();
	});
});

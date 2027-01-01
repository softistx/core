import { describe, expect, test } from 'bun:test';
import { laterChanges } from './later';
import { world } from './world.fixtures';

describe('laterChanges', () => {
	test('is empty right after a merge', async () => {
		const { context, merge, entry } = world();
		const { mergeId } = await merge('a', 'b');
		const found = await entry(mergeId);
		expect(await laterChanges(context, found)).toEqual([]);
	});
});

import { describe, expect, test } from 'bun:test';
import { loadRecord, sourceOf } from './context';
import { world } from './world.fixtures';

describe('context', () => {
	test('refuses a record or a reference kind it does not have', async () => {
		const { context } = world();
		await expect(loadRecord(context, 'nobody')).rejects.toMatchObject({
			code: 'RECORD_NOT_FOUND',
		});
		expect(() => sourceOf(context, 'nothing')).toThrow('kind "nothing"');
		expect(sourceOf(context, 'orders').kind).toBe('orders');
	});
});

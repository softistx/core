import { describe, expect, test } from 'bun:test';
import { isNoop, patchOf, slotOf, snapshotOf } from './snapshot';

describe('snapshot', () => {
	test('tells an absent field from an undefined one', () => {
		expect(slotOf({}, 'a')).toEqual({ present: false });
		expect(slotOf({ a: undefined }, 'a')).toEqual({
			present: true,
			value: undefined,
		});
	});

	test('patches only the fields that still hold the source value', () => {
		const from = snapshotOf({ a: 1, b: 2 }, ['a', 'b']);
		const to = snapshotOf({ a: 10 }, ['a', 'b']);
		expect(patchOf({ a: 1, b: 2 }, ['a', 'b'], from, to)).toEqual({
			set: { a: 10 },
			unset: ['b'],
		});
		expect(isNoop(patchOf({ a: 3, b: 4 }, ['a', 'b'], from, to))).toBe(true);
	});
});

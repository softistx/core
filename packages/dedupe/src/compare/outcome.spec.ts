import { describe, expect, test } from 'bun:test';
import { compareExact, DIFFERENT, SAME } from './outcome';

describe('compareExact', () => {
	test('has no tolerance', () => {
		expect(compareExact('AB1', 'AB1')).toBe(SAME);
		expect(compareExact('AB1', 'AB2')).toBe(DIFFERENT);
	});
});

import { describe, expect, test } from 'bun:test';
import { editDistance } from './distance';

describe('editDistance', () => {
	test.each([
		['', '', 0],
		['', 'abc', 3],
		['martin', 'martin', 0],
		['martin', 'matrin', 1],
		['martin', 'martn', 1],
		['martin', 'marlin', 1],
		['kitten', 'sitting', 3],
	])('%p and %p differ by %p, both ways', (a, b, distance) => {
		expect(editDistance(a, b)).toBe(distance);
		expect(editDistance(b, a)).toBe(distance);
	});
});

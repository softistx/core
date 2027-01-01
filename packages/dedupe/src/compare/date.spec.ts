import { describe, expect, test } from 'bun:test';
import { compareDate } from './date';

describe('compareDate', () => {
	test.each([
		['1990-03-04', '1990-03-04', 'same'],
		['1990-03-04', '1990-04-03', 'swapped'],
		['1990-03-04', '1990-03-05', 'typo'],
		['1989-03-04', '1998-03-04', 'typo'],
		['1990-03-04', '1985-11-20', 'different'],
	] as const)('%p and %p are %p, both ways', (a, b, difference) => {
		expect(compareDate(a, b).difference).toBe(difference);
		expect(compareDate(b, a)).toEqual(compareDate(a, b));
	});
});

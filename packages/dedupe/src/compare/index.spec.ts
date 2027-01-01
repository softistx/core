import { describe, expect, test } from 'bun:test';
import { COMPARERS } from '.';

describe('COMPARERS', () => {
	test('every comparison finds a normalised value the same as itself', () => {
		for (const [name, comparer] of Object.entries(COMPARERS)) {
			const value = comparer.normalise(
				name === 'date' ? '1990-03-04' : '12345678',
			);
			expect(comparer.compare(value, value).difference).toBe('same');
		}
	});
});

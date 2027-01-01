import { describe, expect, test } from 'bun:test';
import { fieldsOf } from '../record/read';
import { compareFields } from './compare-fields';
import { applySwappedNames } from './swapped-names';

const fields = fieldsOf<{ first: string; last: string }>({
	fields: {
		first: { compare: 'text', weight: 2 },
		last: { compare: 'text', weight: 3 },
	},
	blocking: [['last']],
});
const names = { first: 'first', last: 'last' };
const record = (first: string, last: string) =>
	new Map([
		['first', first],
		['last', last],
	]);

const apply = (a: Map<string, string>, b: Map<string, string>) =>
	applySwappedNames(compareFields(fields, a, b), names, a, b);

describe('applySwappedNames', () => {
	test('finds names entered the other way round', () => {
		const result = apply(record('paul', 'martin'), record('martin', 'paul'));
		expect(result.map((entry) => entry.outcome?.difference)).toEqual([
			'swapped',
			'swapped',
		]);
		expect(result.every((entry) => entry.equal)).toBe(true);
	});

	test('a swap with a typo is not an equal value', () => {
		const result = apply(record('paul', 'martin'), record('matrin', 'paul'));
		expect(result[0]?.outcome?.difference).toBe('swapped');
		expect(result[0]?.equal).toBe(false);
	});

	test('keeps the straight reading when it is as good', () => {
		const result = apply(
			record('martin', 'martin'),
			record('martin', 'martin'),
		);
		expect(result[0]?.outcome?.difference).toBe('same');
	});

	test('keeps the straight reading of two different people', () => {
		const result = apply(record('paul', 'martin'), record('marie', 'martin'));
		expect(result[0]?.outcome?.difference).toBe('different');
	});
});

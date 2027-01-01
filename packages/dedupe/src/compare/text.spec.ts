import { describe, expect, test } from 'bun:test';
import { compareText } from './text';

describe('compareText', () => {
	test('ignores spaces', () => {
		expect(compareText('jean pierre', 'jeanpierre').difference).toBe('same');
	});

	test('tolerates a typo in a text long enough', () => {
		expect(compareText('martin', 'matrin').difference).toBe('typo');
		expect(compareText('alexandra', 'alexnadr').difference).toBe('typo');
	});

	test('tolerates nothing in a short text', () => {
		expect(compareText('bo', 'bob').difference).toBe('different');
		expect(compareText('amy', 'any').difference).toBe('different');
	});

	test('two edits are too many below 8 characters', () => {
		expect(compareText('martin', 'marlon').difference).toBe('different');
	});
});

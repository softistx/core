import { describe, expect, test } from 'bun:test';
import { canonical, isEmpty } from './value';

describe('canonical', () => {
	test('is the same for equal values', () => {
		expect(canonical({ a: 1, b: [new Date(0)], c: undefined })).toBe(
			canonical({ b: [new Date(0)], a: 1 }),
		);
		expect(canonical(new Set([2, 1]))).toBe(canonical(new Set([1, 2])));
		expect(canonical(new Map([['a', 1]]))).toBe(canonical(new Map([['a', 1]])));
		expect(canonical(new Uint8Array([1, 2]))).toBe('B1.2');
		expect(canonical({ toJSON: () => 'x' })).toBe(
			canonical({ toJSON: () => 'x' }),
		);
	});

	test('tells different values and types apart', () => {
		const values = [
			1,
			'1',
			1n,
			true,
			null,
			undefined,
			[1],
			{ a: 1 },
			new Date(1),
		];
		expect(new Set(values.map(canonical)).size).toBe(values.length);
	});
});

describe('isEmpty', () => {
	test.each([[undefined], [null], [''], ['  '], [[]]])(
		'%j is empty',
		(value) => {
			expect(isEmpty(value)).toBe(true);
		},
	);

	test.each([[0], [false], ['a'], [[0]], [{}]])('%j is a value', (value) => {
		expect(isEmpty(value)).toBe(false);
	});
});

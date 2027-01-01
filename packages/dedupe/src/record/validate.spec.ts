import { describe, expect, test } from 'bun:test';
import { DedupeError } from '../errors';
import type { RecordTypeConfig } from '../types';
import { validate } from './validate';

interface Item {
	name: string;
	code: string;
}

const valid: RecordTypeConfig<Item> = {
	fields: { name: { compare: 'text', weight: 1 } },
	blocking: [['name']],
};
const levels = { possible: 0.5, strong: 0.9 };

const check = (config: Partial<RecordTypeConfig<Item>>) => () =>
	validate({ ...valid, ...config }, levels, levels);

describe('validate', () => {
	test('accepts a working description', () => {
		expect(check({})).not.toThrow();
	});

	test.each([
		[{ fields: {} }, 'fields: declare at least one field'],
		[
			{ fields: { name: { compare: 'sound' as 'text', weight: 1 } } },
			'fields.name.compare',
		],
		[
			{ fields: { name: { compare: 'text', weight: 0 } } },
			'fields.name.weight',
		],
		[
			{ fields: { name: { compare: 'text', weight: 1, rulesOut: true } } },
			'fields.name.rulesOut',
		],
		[{ names: { first: 'name', last: 'code' } }, 'names.last'],
		[{ names: { first: 'name', last: 'name' } }, 'two different fields'],
		[{ dismissal: [] }, 'dismissal: give at least one field'],
		[{ dismissal: ['name', 'code'] }, 'dismissal[1]: "code" is not declared'],
		[{ blocking: [] }, 'blocking: give at least one rule'],
		[{ blocking: [[]] }, 'blocking[0]'],
		[{ blocking: [['code']] }, '"code" is not declared'],
		[{ blocking: [[{ field: 'name', prefix: 0 }]] }, 'blocking[0].prefix'],
	] satisfies [Partial<RecordTypeConfig<Item>>, string][])(
		'refuses %j',
		(config, message) => {
			expect(check(config)).toThrow(DedupeError);
			expect(check(config)).toThrow(message);
		},
	);

	test('refuses levels out of order', () => {
		expect(() =>
			validate(valid, { possible: 0.9, strong: 0.5 }, levels),
		).toThrow('thresholds');
		expect(() => validate(valid, levels, { possible: 0, strong: 2 })).toThrow(
			'coverage',
		);
	});
});

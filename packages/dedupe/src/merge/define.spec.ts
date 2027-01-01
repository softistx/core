import { describe, expect, test } from 'bun:test';
import { defineMerge } from './define';

interface Item {
	id: string;
	name?: string;
}

const id = (item: Item) => item.id;

describe('defineMerge', () => {
	test.each([
		[[], 'fields: list at least one field'],
		[[''], 'fields[0]'],
		[['name', 'name'], 'listed twice'],
	])('refuses the fields %j', (fields, message) => {
		expect(() => defineMerge<Item>({ id, fields: fields as 'name'[] })).toThrow(
			message,
		);
	});

	test('refuses two rules with one code', () => {
		const rule = { code: 'A', refuses: () => false };
		expect(() =>
			defineMerge<Item>({ id, fields: ['name'], rules: [rule, rule] }),
		).toThrow('rules[1]');
	});

	test('takes its own revision', () => {
		const merger = defineMerge<Item>({
			id,
			fields: ['name'],
			revision: (item) => `v-${item.id}`,
		});
		expect(merger.planMerge({ id: 'a' }, { id: 'b' }).revisions).toEqual({
			a: 'v-a',
			b: 'v-b',
		});
	});
});

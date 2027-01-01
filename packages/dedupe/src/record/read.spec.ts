import { describe, expect, test } from 'bun:test';
import { fieldsOf, readValues } from './read';

interface Item {
	name?: string | null;
	made?: Date;
	count?: number;
	tags?: string[];
}

const fields = fieldsOf<Item>({
	fields: {
		name: { compare: 'text', weight: 1 },
		made: { compare: 'date', weight: 1 },
		count: { compare: 'identifier', weight: 1 },
	},
	blocking: [['name']],
});

describe('readValues', () => {
	test('normalises each declared field', () => {
		const values = readValues(fields, {
			name: ' Blue  Chair ',
			made: new Date('2020-05-06T10:00:00Z'),
			count: 12,
		});
		expect(Object.fromEntries(values)).toEqual({
			name: 'blue chair',
			made: '2020-05-06',
			count: '12',
		});
	});

	test('absent, null and an invalid Date are no value', () => {
		const values = readValues(fields, {
			name: null,
			made: new Date('no'),
		});
		expect([...values.values()]).toEqual(['', '', '']);
	});

	test('reads through get and normalise', () => {
		const tagged = fieldsOf<Item>({
			fields: {
				tags: {
					compare: 'text',
					weight: 1,
					get: (item) => item.tags?.[0],
					normalise: (text) => text.slice(0, 3),
				},
			},
			blocking: [['tags']],
		});
		expect(readValues(tagged, { tags: ['abcdef'] }).get('tags')).toBe('abc');
	});

	test('refuses a value it cannot compare, without showing it', () => {
		const list = fieldsOf<Item>({
			fields: { tags: { compare: 'text', weight: 1 } },
			blocking: [['tags']],
		});
		expect(() => readValues(list, { tags: ['secret'] })).toThrow('fields.tags');
		expect(() => readValues(list, { tags: ['secret'] })).not.toThrow('secret');
	});
});

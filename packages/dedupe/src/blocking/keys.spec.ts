import { describe, expect, test } from 'bun:test';
import { fieldsOf } from '../record/read';
import { type Blocking, keysOf } from './keys';

interface Contact {
	first?: string;
	last?: string;
	born?: string;
	phone?: string;
}

const blocking: Blocking<Contact> = {
	fields: fieldsOf<Contact>({
		fields: {
			first: { compare: 'text', weight: 1 },
			last: { compare: 'text', weight: 1 },
			born: { compare: 'date', weight: 1 },
			phone: { compare: 'phone', weight: 1 },
		},
		blocking: [['last']],
	}),
	names: { first: 'first', last: 'last' },
	rules: [['last', 'born'], ['phone'], [{ field: 'last', prefix: 3 }, 'first']],
};

const shared = (a: Contact, b: Contact) => {
	const keys = new Set(keysOf(blocking, a));
	return keysOf(blocking, b).filter((key) => keys.has(key));
};

describe('keysOf', () => {
	test('gives a key per rule that has all its values', () => {
		expect(keysOf(blocking, { last: 'Martin' })).toEqual([]);
		expect(keysOf(blocking, { phone: '06 12 34 56 78' })).toEqual([
			'phone=["12345678"]',
		]);
	});

	test('swapped names share a key', () => {
		expect(
			shared(
				{ first: 'Paul', last: 'Martin', born: '1990-03-04' },
				{ first: 'Martin', last: 'Paul', born: '1990-03-04' },
			).length,
		).toBeGreaterThan(0);
	});

	test('a country code does not split a phone number', () => {
		expect(
			shared({ phone: '+33 6 12 34 56 78' }, { phone: '0612345678' }),
		).toHaveLength(1);
	});

	test('a prefix gathers the ends of a name', () => {
		expect(
			shared(
				{ first: 'Paul', last: 'Martin' },
				{ first: 'paul', last: 'Marten' },
			),
		).toHaveLength(1);
	});

	test('without a name pair, a field keeps its own value', () => {
		expect(
			keysOf(
				{ ...blocking, names: undefined, rules: [['first']] },
				{ first: 'Paul', last: 'Martin' },
			),
		).toEqual(['first=["paul"]']);
	});
});

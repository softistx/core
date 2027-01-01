import { describe, expect, test } from 'bun:test';
import { defineRecordType } from '../record/define';

interface Contact {
	firstName?: string;
	lastName?: string;
	birthDate?: string;
	phone?: string;
	email?: string;
	taxId?: string;
}

const contacts = defineRecordType<Contact>({
	fields: {
		firstName: { compare: 'text', weight: 2 },
		lastName: { compare: 'text', weight: 3 },
		birthDate: { compare: 'date', weight: 3 },
		phone: { compare: 'phone', weight: 2 },
		email: { compare: 'exact', weight: 2 },
		taxId: { compare: 'identifier', weight: 4, rulesOut: true },
	},
	names: { first: 'firstName', last: 'lastName' },
	blocking: [['lastName', 'birthDate']],
});

const sam: Contact = {
	firstName: 'Samuel',
	lastName: 'Lefèvre',
	birthDate: '1990-03-04',
	phone: '+33 6 12 34 56 78',
	email: 'sam@example.com',
	taxId: 'AB-123',
};

const differences = (a: Contact, b: Contact) =>
	Object.fromEntries(
		contacts
			.score(a, b)
			.reasons.map(({ field, difference }) => [field, difference]),
	);

describe('score', () => {
	test('the same contact is a strong match', () => {
		expect(contacts.score(sam, sam)).toMatchObject({
			score: 1,
			level: 'strong',
			coverage: 1,
			ruledOut: false,
		});
	});

	test('accents, case and phone formats do not count', () => {
		const copy = {
			...sam,
			lastName: 'LEFEVRE',
			phone: '06 12 34 56 78',
			taxId: 'ab123',
		};
		expect(contacts.score(sam, copy)).toMatchObject({
			score: 1,
			level: 'strong',
		});
	});

	test('a typo in a last name keeps a strong match', () => {
		const copy = { ...sam, lastName: 'Lefevre'.replace('vr', 'rv') };
		expect(contacts.score(sam, copy).level).toBe('strong');
		expect(differences(sam, copy)['lastName']).toBe('typo');
	});

	test('a typo in a first name is at most a possible match', () => {
		const copy = { ...sam, firstName: 'Samule' };
		expect(contacts.score(sam, copy).level).toBe('possible');
		expect(differences(sam, copy)['firstName']).toBe('typo');
	});

	test('swapped names are still a strong match', () => {
		const copy = { ...sam, firstName: 'Lefevre', lastName: 'Samuel' };
		expect(contacts.score(sam, copy).level).toBe('strong');
		expect(differences(sam, copy)['firstName']).toBe('swapped');
	});

	test.each([
		['Lucas', 'Emma'],
		['Jean', 'Joan'],
		['Marie', 'Maria'],
		['Alexandre', 'Alexandra'],
		['Lee', 'Leo'],
		['Louise', undefined],
	])('twins %p and %p are never a strong match', (first, second) => {
		const twin = (firstName: string | undefined): Contact => ({
			...sam,
			...(firstName ? { firstName } : { firstName: '' }),
		});
		const loose = defineRecordType<Contact>({
			fields: {
				firstName: { compare: 'text', weight: 1 },
				lastName: { compare: 'text', weight: 10 },
				birthDate: { compare: 'date', weight: 10 },
				taxId: { compare: 'identifier', weight: 10 },
			},
			names: { first: 'firstName', last: 'lastName' },
			blocking: [['lastName']],
			thresholds: { possible: 0.1, strong: 0.1 },
		});
		expect(loose.score(twin(first), twin(second)).level).toBe('possible');
		expect(contacts.score(twin(first), twin(second)).level).not.toBe('strong');
	});

	test('a differing identifier rules a pair out', () => {
		expect(contacts.score(sam, { ...sam, taxId: 'AB-124' })).toMatchObject({
			score: 0,
			level: 'none',
			ruledOut: true,
		});
	});

	test('a missing field is neither for nor against', () => {
		const partial: Contact = {
			firstName: 'Samuel',
			lastName: 'Lefevre',
			birthDate: '1990-03-04',
			phone: '0612345678',
		};
		expect(contacts.score(sam, partial)).toMatchObject({
			score: 1,
			level: 'strong',
			coverage: 0.625,
		});
	});

	test('little in common is no strong match, less is no match', () => {
		expect(
			contacts.score(
				{ lastName: 'Martin', phone: '0612345678' },
				{ lastName: 'Martin', phone: '0612345678' },
			).level,
		).toBe('possible');
		expect(
			contacts.score({ lastName: 'Martin' }, { lastName: 'Martin' }).level,
		).toBe('none');
		expect(contacts.score({}, {})).toMatchObject({ score: 0, level: 'none' });
	});

	test('is symmetric', () => {
		const others: Contact[] = [
			{},
			sam,
			{ firstName: 'Lefevre', lastName: 'Samuel' },
			{ firstName: 'Lefvere', lastName: 'Samule', birthDate: '1990-04-03' },
			{ firstName: 'Paul', phone: '0612345678', taxId: 'Z9' },
		];
		for (const a of others)
			for (const b of others)
				expect(contacts.score(a, b)).toEqual(contacts.score(b, a));
	});

	test('reasons hold field names and kinds only', () => {
		const other = { ...sam, firstName: 'Paul', email: 'p@example.com' };
		const json = JSON.stringify(contacts.score(sam, other)).toLowerCase();
		for (const value of [...Object.values(sam), ...Object.values(other)])
			expect(json).not.toContain(value.toLowerCase());
	});
});

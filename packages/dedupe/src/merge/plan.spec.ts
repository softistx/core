import { describe, expect, test } from 'bun:test';
import { defineMerge } from './define';

interface Contact {
	id: string;
	name?: string;
	email?: string | null;
	phone?: string;
	tags?: string[];
	locked?: boolean;
}

const contacts = defineMerge<Contact>({
	id: (contact) => contact.id,
	fields: ['name', 'email', 'phone', 'tags'],
	rules: [
		{
			code: 'LOCKED',
			refuses: (kept, closed) => !!(kept.locked || closed.locked),
		},
	],
});

const full: Contact = {
	id: 'b',
	name: 'Sam',
	email: 'sam@example.com',
	phone: '0612345678',
};
const thin: Contact = { id: 'a', name: 'Samuel', email: null, tags: ['x'] };

describe('planMerge', () => {
	test('keeps the most complete and lists only what differs', () => {
		const plan = contacts.planMerge(thin, full);
		expect(plan).toMatchObject({ keptId: 'b', closedId: 'a', refusals: [] });
		expect(plan.fields).toEqual([
			{ field: 'name', kind: 'conflict', from: 'b' },
			{ field: 'email', kind: 'fill', from: 'b' },
			{ field: 'phone', kind: 'fill', from: 'b' },
			{ field: 'tags', kind: 'fill', from: 'a' },
		]);
		expect(contacts.planMerge(full, thin)).toEqual(plan);
	});

	test('breaks a tie with the lowest id, either way round', () => {
		const a = { id: 'a', name: 'x' };
		const b = { id: 'b', name: 'y' };
		expect(contacts.planMerge(a, b).keptId).toBe('a');
		expect(contacts.planMerge(b, a).keptId).toBe('a');
	});

	test('takes the caller choice of record and of values', () => {
		const plan = contacts.planMerge(full, thin, {
			keep: 'a',
			take: { name: 'b' },
		});
		expect(plan).toMatchObject({ keptId: 'a', proposedKeptId: 'b' });
		expect(plan.fields[0]).toEqual({
			field: 'name',
			kind: 'conflict',
			from: 'b',
		});
	});

	test('equal and doubly empty fields are not listed', () => {
		const plan = contacts.planMerge(
			{ id: 'a', name: 'x', email: null, phone: '' },
			{ id: 'b', name: 'x' },
		);
		expect(plan.fields).toEqual([]);
	});

	test('returns the refusals of the rules', () => {
		expect(
			contacts.planMerge(full, { ...thin, locked: true }).refusals,
		).toEqual(['LOCKED']);
	});

	test.each([
		[{ keep: 'z' }, 'keep:'],
		[{ take: { phone: 'b' } }, 'take.phone'],
		[{ take: { name: 'z' } }, 'take.name'],
		[{ take: { unknown: 'a' } }, 'take.unknown'],
	])('refuses the choice %j', (options, message) => {
		expect(() => contacts.planMerge(full, thin, options)).toThrow(message);
	});

	test('refuses one record twice', () => {
		expect(() => contacts.planMerge(full, full)).toThrow(
			'two different records',
		);
	});

	test('holds no value', () => {
		const json = JSON.stringify(contacts.planMerge(full, thin));
		expect(json).not.toContain('example.com');
		expect(json).not.toContain('Sam');
	});
});

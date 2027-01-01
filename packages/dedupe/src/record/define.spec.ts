import { describe, expect, test } from 'bun:test';
import { DedupeError } from '../errors';
import { defineRecordType } from './define';

describe('defineRecordType', () => {
	test('checks the description when it is made', () => {
		expect(() =>
			defineRecordType<{ name: string }>({ fields: {}, blocking: [] }),
		).toThrow(DedupeError);
	});

	test('fingerprints only the fields of dismissal, in any order', () => {
		interface Item {
			name: string;
			code: string;
			note: string;
		}
		const description = {
			fields: {
				name: { compare: 'text', weight: 1 },
				code: { compare: 'identifier', weight: 1 },
				note: { compare: 'text', weight: 1 },
			},
			blocking: [['name']],
		} as const;
		const items = defineRecordType<Item>({
			...description,
			dismissal: ['name', 'code'],
		});
		const a = { name: 'chair', code: 'A1', note: 'red' };
		const b = { name: 'chairs', code: 'A2', note: 'blue' };
		const print = items.fingerprint(a, b);

		expect(items.fingerprint({ ...a, note: 'green' }, b)).toBe(print);
		expect(items.fingerprint({ ...a, code: 'A3' }, b)).not.toBe(print);
		expect(items.fingerprint(b, a)).toBe(print);
		expect(
			defineRecordType<Item>({
				...description,
				dismissal: ['code', 'name'],
			}).fingerprint(a, b),
		).toBe(print);
	});

	test('takes its own levels', () => {
		const products = defineRecordType<{ name: string }>({
			fields: { name: { compare: 'text', weight: 1 } },
			blocking: [['name']],
			thresholds: { strong: 0.8 },
		});
		expect(
			products.score({ name: 'armchair' }, { name: 'armchiar' }).level,
		).toBe('strong');
	});
});

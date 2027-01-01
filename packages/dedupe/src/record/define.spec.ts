import { describe, expect, test } from 'bun:test';
import { DedupeError } from '../errors';
import { defineRecordType } from './define';

describe('defineRecordType', () => {
	test('checks the description when it is made', () => {
		expect(() =>
			defineRecordType<{ name: string }>({ fields: {}, blocking: [] }),
		).toThrow(DedupeError);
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

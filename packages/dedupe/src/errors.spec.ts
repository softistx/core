import { describe, expect, test } from 'bun:test';
import { DedupeError } from './errors';

describe('DedupeError', () => {
	test('carries a stable code and its message', () => {
		const error = new DedupeError('INVALID_VALUE', 'field "a": fix it');
		expect(error).toBeInstanceOf(Error);
		expect(error.name).toBe('DedupeError');
		expect(error.code).toBe('INVALID_VALUE');
		expect(error.message).toBe('field "a": fix it');
	});
});

describe('DedupeError details', () => {
	test('carries the refusals and the merge in the way', () => {
		const error = new DedupeError('REFUSED', 'no', {
			refusals: ['A'],
			mergeId: 'm',
		});
		expect(error.refusals).toEqual(['A']);
		expect(error.mergeId).toBe('m');
		expect(new DedupeError('REFUSED', 'no').mergeId).toBeUndefined();
	});
});

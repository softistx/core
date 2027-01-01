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

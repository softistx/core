import { describe, expect, test } from 'bun:test';
import { REGEX } from './regex.utils';

describe('REGEX.ssn', () => {
	test('matches a social security number', () => {
		expect(REGEX.ssn.test('123-45-6789')).toBeTrue();
	});

	test('refuses the reserved and malformed ones', () => {
		for (const value of [
			'000-45-6789',
			'666-45-6789',
			'900-45-6789',
			'123-00-6789',
			'123-45-0000',
			'123456789',
			'\\d\\d\\d-45-6789',
		]) {
			expect(REGEX.ssn.test(value)).toBeFalse();
		}
	});
});

import { describe, expect, test } from 'bun:test';
import { comparePhone } from './phone';

describe('comparePhone', () => {
	test.each([
		['+33612345678', '0612345678', 'same'],
		['+33612345678', '+44612345678', 'different'],
		['0612345678', '0612345679', 'different'],
		['+33612345678', '345678', 'different'],
		['612345678', '0612345678', 'different'],
	] as const)('%p and %p are %p, both ways', (a, b, difference) => {
		expect(comparePhone(a, b).difference).toBe(difference);
		expect(comparePhone(b, a).difference).toBe(difference);
	});
});

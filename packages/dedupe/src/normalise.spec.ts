import { describe, expect, test } from 'bun:test';
import {
	normaliseDate,
	normaliseExact,
	normaliseIdentifier,
	normalisePhone,
	normaliseText,
} from './normalise';

describe('normalisers', () => {
	test('text drops case, accents and punctuation', () => {
		expect(normaliseText('  Jérôme-André  O’Neil ')).toBe(
			'jerome andre o neil',
		);
		expect(normaliseText('Søren Łukasz Straße')).toBe('soren lukasz strasse');
		expect(normaliseText(' -- ')).toBe('');
	});

	test('exact keeps punctuation', () => {
		expect(normaliseExact(' Sam.Lee@Example.COM ')).toBe('sam.lee@example.com');
	});

	test('identifier keeps letters and digits', () => {
		expect(normaliseIdentifier(' ab-12.3 ')).toBe('AB123');
	});

	test('phone keeps digits and the international mark', () => {
		expect(normalisePhone('+33 (0)6 12-34-56-78')).toBe('+33612345678');
		expect(normalisePhone('0033 612 34 56 78')).toBe('+33612345678');
		expect(normalisePhone('06 12 34 56 78')).toBe('0612345678');
		expect(normalisePhone('n/a')).toBe('');
	});

	test('date takes ISO dates that exist', () => {
		expect(normaliseDate('1990-03-04')).toBe('1990-03-04');
		expect(normaliseDate('1990-03-04T22:00:00Z')).toBe('1990-03-04');
		expect(normaliseDate('1990-02-30')).toBe('');
		expect(normaliseDate('04/03/1990')).toBe('');
	});
});

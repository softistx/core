import { describe, expect, test } from 'bun:test';
import { fieldsOf } from '../record/read';
import { fingerprintPair } from './fingerprint';

interface Item {
	name: string;
	code: string;
	note?: string;
}

const fields = fieldsOf<Item>({
	fields: {
		name: { compare: 'text', weight: 1 },
		code: { compare: 'identifier', weight: 1 },
	},
	blocking: [['name']],
});

const a: Item = { name: 'Blue chair', code: 'A-1' };
const b: Item = { name: 'Blue chairs', code: 'A-2' };
const print = fingerprintPair(fields, a, b);

describe('fingerprintPair', () => {
	test('does not depend on the order of the records or of the fields', () => {
		expect(fingerprintPair(fields, b, a)).toBe(print);
		expect(fingerprintPair([...fields].reverse(), a, b)).toBe(print);
	});

	test('ignores what is not declared and how a value is written', () => {
		expect(
			fingerprintPair(
				fields,
				{ name: 'BLUE  CHAIR', code: 'a1', note: 'x' },
				b,
			),
		).toBe(print);
	});

	test('changes with a declared value', () => {
		expect(fingerprintPair(fields, { ...a, code: 'A-3' }, b)).not.toBe(print);
	});

	test('holds no value', () => {
		expect(print).toMatch(/^[0-9a-f]{64}$/);
	});
});

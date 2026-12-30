import { describe, expect, test } from 'bun:test';
import { Types } from 'mongoose';
import { required } from './required.validator';

const { validator } = required(true);
const isValid = (value: unknown) => validator.call({}, value);

describe('required', () => {
	test.each([
		['false', false],
		['true', true],
		['zero', 0],
		['a bigint', 1n],
		['a date', new Date()],
		['an ObjectId', new Types.ObjectId()],
		['a Decimal128', Types.Decimal128.fromString('1.5')],
		['a string', 'a'],
		['an array', [1]],
		['an object', { a: 1 }],
	])('accepts %s', (_name, value) => {
		expect(isValid(value)).toBeTrue();
	});

	test.each([
		['undefined', undefined],
		['null', null],
		['an empty string', ''],
		['an empty array', []],
		['an empty object', {}],
		['an empty map', new Map()],
		['an empty set', new Set()],
		['an empty buffer', Buffer.alloc(0)],
	])('refuses %s', (_name, value) => {
		expect(isValid(value)).toBeFalse();
	});
});

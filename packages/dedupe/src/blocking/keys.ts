import { type Field, readValues, type Values } from '../record/read';
import type { BlockingPart } from '../types';

/** Digits of a phone number kept in a key, so that a country code does not split it. */
const PHONE_DIGITS = 8;

export interface Blocking<R> {
	fields: readonly Field<R>[];
	names: { first: string; last: string } | undefined;
	rules: readonly (readonly BlockingPart<string>[])[];
}

const nameOf = (part: BlockingPart<string>): string =>
	typeof part === 'string' ? part : part.field;

const keyValue = <R>(
	{ fields }: Blocking<R>,
	values: Values,
	part: BlockingPart<string>,
	source: string,
): string => {
	const compare = fields.find((field) => field.name === nameOf(part))?.spec
		.compare;
	let value = values.get(source) ?? '';
	if (compare === 'phone') value = value.slice(-PHONE_DIGITS);
	if (compare === 'text') value = value.replaceAll(' ', '');
	return typeof part === 'string'
		? value
		: [...value].slice(0, part.prefix).join('');
};

/**
 * The values each part of a rule can take. A name field also takes the value
 * of the other one, so that swapped names share a key.
 */
const variants = <R>(
	blocking: Blocking<R>,
	values: Values,
	rule: readonly BlockingPart<string>[],
): string[][] => {
	const { names } = blocking;
	const plain = (sources: (part: BlockingPart<string>) => string) =>
		rule.map((part) => keyValue(blocking, values, part, sources(part)));
	if (!names) return [plain(nameOf)];
	const other: Record<string, string> = {
		[names.first]: names.last,
		[names.last]: names.first,
	};
	return [plain(nameOf), plain((part) => other[nameOf(part)] ?? nameOf(part))];
};

export const keysOf = <R extends object>(
	blocking: Blocking<R>,
	record: R,
): string[] => {
	const values = readValues(blocking.fields, record);
	const keys = new Set<string>();
	for (const rule of blocking.rules) {
		const label = rule
			.map((part) =>
				typeof part === 'string' ? part : `${part.field}:${part.prefix}`,
			)
			.join('+');
		for (const parts of variants(blocking, values, rule)) {
			if (parts.includes('')) continue;
			keys.add(`${label}=${JSON.stringify(parts)}`);
		}
	}
	return [...keys];
};

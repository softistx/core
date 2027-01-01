import { COMPARERS } from '../compare';
import { DedupeError } from '../errors';
import type { FieldSpec, RecordTypeConfig } from '../types';

/** A declared field, ready to be read. */
export interface Field<R> {
	name: string;
	spec: FieldSpec<R>;
}

export const fieldsOf = <R extends object>(
	config: RecordTypeConfig<R>,
): Field<R>[] =>
	(Object.entries(config.fields) as [string, FieldSpec<R>][]).map(
		([name, spec]) => ({ name, spec }),
	);

const textOf = (name: string, value: unknown): string => {
	if (value === null || value === undefined) return '';
	if (typeof value === 'string') return value;
	if (typeof value === 'number' || typeof value === 'bigint')
		return String(value);
	if (typeof value === 'boolean') return String(value);
	if (value instanceof Date)
		return Number.isNaN(value.getTime()) ? '' : value.toISOString();
	throw new DedupeError(
		'INVALID_VALUE',
		`fields.${name}: the value is not a string, number, boolean or Date; give the field a get() that answers one`,
	);
};

/** The normalised value of a field; `''` when the record has none. */
export const readValue = <R extends object>(
	{ name, spec }: Field<R>,
	record: R,
): string => {
	const raw = spec.get
		? spec.get(record)
		: (record as Record<string, unknown>)[name];
	const text = textOf(name, raw);
	if (text === '') return '';
	return (spec.normalise ?? COMPARERS[spec.compare].normalise)(text);
};

export type Values = ReadonlyMap<string, string>;

/** Every declared field of a record, normalised. */
export const readValues = <R extends object>(
	fields: readonly Field<R>[],
	record: R,
): Values =>
	new Map(fields.map((field) => [field.name, readValue(field, record)]));

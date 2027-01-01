import { createHash } from 'node:crypto';
import { DedupeError } from '../errors';
import { planPair } from './plan';
import type { MergeConfig, Merger } from './types';
import { canonical } from './value';

const fail = (message: string): never => {
	throw new DedupeError('INVALID_MERGE', message);
};

const unique = (path: string, values: readonly string[]): void => {
	values.forEach((value, index) => {
		if (value === '') fail(`${path}[${index}]: give a non-empty name`);
		if (values.indexOf(value) !== index)
			fail(`${path}[${index}]: "${value}" is listed twice`);
	});
};

const hashOf = (record: unknown): string =>
	createHash('sha256').update(canonical(record)).digest('hex');

/** Describes how two records of a type are merged. */
export const defineMerge = <R extends object>(
	config: MergeConfig<R>,
): Merger<R> => {
	if (config.fields.length === 0) fail('fields: list at least one field');
	unique('fields', config.fields);
	unique(
		'rules',
		(config.rules ?? []).map((rule) => rule.code),
	);
	const revision = config.revision ?? hashOf;
	return {
		fields: [...config.fields],
		id: config.id,
		revision,
		planMerge: (a, b, options = {}) =>
			planPair(config, revision, a, b, options),
	};
};

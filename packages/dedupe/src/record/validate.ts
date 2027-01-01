import { COMPARERS } from '../compare';
import { DedupeError } from '../errors';
import type { FieldSpec, RecordTypeConfig, Thresholds } from '../types';

const fail = (message: string): never => {
	throw new DedupeError('INVALID_RECORD_TYPE', message);
};

const checkField = <R>(name: string, spec: FieldSpec<R>): void => {
	if (!Object.hasOwn(COMPARERS, spec.compare))
		fail(
			`fields.${name}.compare: use one of ${Object.keys(COMPARERS).join(', ')}`,
		);
	if (!(Number.isFinite(spec.weight) && spec.weight > 0))
		fail(`fields.${name}.weight: give a number above 0`);
	if (spec.rulesOut && spec.compare !== 'identifier')
		fail(`fields.${name}.rulesOut: only a field compared as identifier has it`);
};

const checkLevels = (key: string, { possible, strong }: Thresholds): void => {
	if (!(possible >= 0 && possible <= strong && strong <= 1))
		fail(`${key}: give 0 <= possible <= strong <= 1`);
};

/** Throws on the first option that cannot work, naming its key path. */
export const validate = <R extends object>(
	config: RecordTypeConfig<R>,
	thresholds: Thresholds,
	coverage: Thresholds,
): void => {
	const fields = Object.entries(config.fields) as [string, FieldSpec<R>][];
	if (fields.length === 0) fail('fields: declare at least one field');
	for (const [name, spec] of fields) checkField(name, spec);
	const declared = (path: string, name: string) => {
		if (!Object.hasOwn(config.fields, name))
			fail(`${path}: "${name}" is not declared in fields`);
	};
	if (config.names) {
		declared('names.first', config.names.first);
		declared('names.last', config.names.last);
		if (config.names.first === config.names.last)
			fail('names: first and last must be two different fields');
	}
	if (config.blocking.length === 0) fail('blocking: give at least one rule');
	config.blocking.forEach((rule, index) => {
		if (rule.length === 0) fail(`blocking[${index}]: give at least one field`);
		for (const part of rule) {
			if (typeof part === 'string') declared(`blocking[${index}]`, part);
			else {
				declared(`blocking[${index}]`, part.field);
				if (!(Number.isInteger(part.prefix) && part.prefix > 0))
					fail(`blocking[${index}].prefix: give a whole number above 0`);
			}
		}
	});
	if (config.dismissal) {
		if (config.dismissal.length === 0)
			fail('dismissal: give at least one field, or leave it out');
		config.dismissal.forEach((name, index) => {
			declared(`dismissal[${index}]`, name);
		});
	}
	checkLevels('thresholds', thresholds);
	checkLevels('coverage', coverage);
};

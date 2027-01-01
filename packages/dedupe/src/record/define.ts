import { keysOf } from '../blocking/keys';
import { fingerprintPair } from '../dismiss/fingerprint';
import { scorePair } from '../match/score';
import type { RecordType, RecordTypeConfig, Thresholds } from '../types';
import { fieldsOf } from './read';
import { validate } from './validate';

const THRESHOLDS: Thresholds = { possible: 0.7, strong: 0.9 };
const COVERAGE: Thresholds = { possible: 0.3, strong: 0.6 };

/** Describes a record type. Throws `DedupeError` on an option that cannot work. */
export const defineRecordType = <R extends object>(
	config: RecordTypeConfig<R>,
): RecordType<R> => {
	const thresholds = { ...THRESHOLDS, ...config.thresholds };
	const coverage = { ...COVERAGE, ...config.coverage };
	validate(config, thresholds, coverage);
	const fields = fieldsOf(config);
	const names = config.names && { ...config.names };
	const scoring = { fields, names, thresholds, coverage };
	const blocking = { fields, names, rules: config.blocking };
	const listed = config.dismissal && new Set<string>(config.dismissal);
	const dismissal = listed
		? fields.filter((field) => listed.has(field.name))
		: fields;
	return {
		blockingKeys: (record) => keysOf(blocking, record),
		score: (a, b) => scorePair(scoring, a, b),
		fingerprint: (a, b) => fingerprintPair(dismissal, a, b),
	};
};

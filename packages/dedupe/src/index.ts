export type { DedupeErrorCode } from './errors';
export { DedupeError } from './errors';
export {
	normaliseDate,
	normaliseExact,
	normaliseIdentifier,
	normalisePhone,
	normaliseText,
} from './normalise';
export { defineRecordType } from './record/define';
export type {
	BlockingPart,
	Comparison,
	Difference,
	FieldSpec,
	Match,
	MatchLevel,
	Reason,
	RecordType,
	RecordTypeConfig,
	Thresholds,
} from './types';

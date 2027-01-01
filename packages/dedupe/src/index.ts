export type { DedupeErrorCode, DedupeErrorDetails } from './errors';
export { DedupeError } from './errors';
export type {
	LaterChange,
	MergeEntry,
	MergeStatus,
	Slot,
	Snapshot,
} from './execute/entry';
export type {
	ExecutorOptions,
	MergeExecutor,
	RunOptions,
} from './execute/executor';
export { createMergeExecutor } from './execute/executor';
export type {
	Clock,
	FieldPatch,
	MergeJournal,
	MergePorts,
	RecordLease,
	RecordStore,
	ReferenceSource,
	StoredRecord,
} from './execute/ports';
export type { MergeReport, UndoReport } from './execute/report';
export { defineMerge } from './merge/define';
export type {
	MergeConfig,
	MergePlan,
	MergeRule,
	Merger,
	PlannedField,
	PlanOptions,
} from './merge/types';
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

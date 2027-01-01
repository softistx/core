/** What was wrong. Stable across releases. */
export type DedupeErrorCode =
	| 'INVALID_RECORD_TYPE'
	| 'INVALID_VALUE'
	| 'INVALID_MERGE'
	| 'SAME_RECORD'
	| 'INVALID_CHOICE'
	| 'REFUSED'
	| 'RECORD_NOT_FOUND'
	| 'RECORD_CLOSED'
	| 'STALE_PLAN'
	| 'LEASE_HELD'
	| 'LEASE_LOST'
	| 'MERGE_NOT_FOUND'
	| 'MERGE_UNFINISHED'
	| 'UNDO_OUT_OF_ORDER'
	| 'AMBIGUOUS_REFERENCE'
	| 'RECORD_BUSY'
	| 'UNKNOWN_REFERENCE_KIND';

export interface DedupeErrorDetails {
	/** The codes of the rules that refuse, with `REFUSED`. */
	refusals?: readonly string[];
	/** The merge in the way or to resume, with `MERGE_UNFINISHED`, `RECORD_BUSY` and, when one is known, `UNDO_OUT_OF_ORDER`. */
	mergeId?: string;
}

/**
 * The one error this package throws. Its message names what to change and
 * never holds a value read from a record.
 */
export class DedupeError extends Error {
	readonly code: DedupeErrorCode;
	readonly refusals?: readonly string[];
	readonly mergeId?: string;

	constructor(
		code: DedupeErrorCode,
		message: string,
		details: DedupeErrorDetails = {},
	) {
		super(message);
		this.name = 'DedupeError';
		this.code = code;
		if (details.refusals) this.refusals = details.refusals;
		if (details.mergeId) this.mergeId = details.mergeId;
	}
}

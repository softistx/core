/** What was wrong. Stable across releases. */
export type DedupeErrorCode = 'INVALID_RECORD_TYPE' | 'INVALID_VALUE';

/**
 * The one error this package throws. Its message names the field or option to
 * change and never holds a value read from a record.
 */
export class DedupeError extends Error {
	readonly code: DedupeErrorCode;

	constructor(code: DedupeErrorCode, message: string) {
		super(message);
		this.name = 'DedupeError';
		this.code = code;
	}
}

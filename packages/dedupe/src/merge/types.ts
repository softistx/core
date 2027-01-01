/** A rule of the application that forbids a merge. */
export interface MergeRule<R> {
	/** Stable: what the application shows or logs. */
	code: string;
	refuses: (kept: R, closed: R) => boolean;
}

export interface MergeConfig<R extends object> {
	id: (record: R) => string;
	/** The fields a merge carries over. Never the id. */
	fields: readonly (keyof R & string)[];
	rules?: readonly MergeRule<R>[];
	/**
	 * Changes whenever the record does (a version number). Default: a hash of
	 * the whole record as given.
	 */
	revision?: (record: R) => string;
}

export interface PlannedField {
	field: string;
	/** `fill`: one record has no value. `conflict`: both have one. */
	kind: 'fill' | 'conflict';
	/** The id of the record whose value the merged record gets. */
	from: string;
}

/** What a merge would do. Plain data, and no record value. */
export interface MergePlan {
	keptId: string;
	closedId: string;
	/** The one proposed: the most complete, then the lowest id. */
	proposedKeptId: string;
	/** Only the fields that differ. */
	fields: PlannedField[];
	/** The codes of the rules that refuse. A refused plan cannot be executed. */
	refusals: string[];
	/** The state of both records when planned, by id. */
	revisions: Record<string, string>;
}

export interface PlanOptions {
	/** The id of the record to keep, instead of the proposed one. */
	keep?: string;
	/** For a conflict, the id of the record whose value wins. Default: the kept one. */
	take?: Record<string, string>;
}

export interface Merger<R extends object> {
	readonly fields: readonly string[];
	id(record: R): string;
	revision(record: R): string;
	/** Pure. The same answer for `(a, b)` and `(b, a)`. */
	planMerge(a: R, b: R, options?: PlanOptions): MergePlan;
}

/** A field's value, or its absence. */
export type Slot = { present: false } | { present: true; value: unknown };

export type Snapshot = Record<string, Slot>;

/** Something that happened after a merge, which its undo leaves in place. */
export type LaterChange =
	| { type: 'field'; record: 'kept' | 'closed'; field: string }
	| { type: 'reference'; kind: string; id: string };

export type MergeStatus = 'merging' | 'merged' | 'undoing' | 'undone';

/** One merge in the journal: all that its undo needs. */
export interface MergeEntry {
	id: string;
	keptId: string;
	closedId: string;
	status: MergeStatus;
	startedAt: Date;
	finishedAt?: Date;
	undoneAt?: Date;
	/** The merges of the kept record that were not undone when this one began. */
	follows: string[];
	/** The merged fields of both records before the merge. */
	before: { kept: Snapshot; closed: Snapshot };
	/** The fields of the kept record that the merge writes, as it writes them. */
	after: Snapshot;
	/** What referred to the kept record before the merge, per kind. */
	held: Record<string, string[]>;
	/** What the merge moves from the closed record, per kind. */
	moved: Record<string, string[]>;
	/** The fields of both records found changed when the merge ended. */
	changedDuring?: LaterChange[];
	/** Set by the undo. */
	later?: LaterChange[];
}

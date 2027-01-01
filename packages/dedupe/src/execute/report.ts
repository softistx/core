import type { LaterChange, MergeEntry } from './entry';
import { writtenFields } from './snapshot';

export interface MergeReport {
	action: 'merge';
	/** True when nothing was written. */
	dryRun: boolean;
	/** Absent on a dry run. */
	mergeId?: string;
	keptId: string;
	closedId: string;
	/**
	 * The fields of the kept record that the merge changed. A field edited
	 * while it ran is not among them: it is in `later`.
	 */
	fields: string[];
	/** How many references move, per kind. */
	references: Record<string, number>;
	/**
	 * The fields of both records edited while the merge ran, for a person to
	 * sort. Empty on a dry run.
	 */
	later: LaterChange[];
}

export interface UndoReport {
	action: 'undo';
	dryRun: boolean;
	mergeId: string;
	keptId: string;
	closedId: string;
	/** The fields of the kept record that get their former value back. */
	fields: string[];
	/** How many references go back, per kind. */
	references: Record<string, number>;
	/** Left in place, for a person to sort. */
	later: LaterChange[];
}

export const countsOf = (
	lists: Record<string, readonly string[]>,
): Record<string, number> =>
	Object.fromEntries(
		Object.entries(lists).map(([kind, ids]) => [kind, ids.length]),
	);

/** The written fields of the kept record that `later` does not name. */
const untouched = (entry: MergeEntry, later: LaterChange[]): string[] => {
	const edited = new Set(
		later.flatMap((change) =>
			change.type === 'field' && change.record === 'kept' ? [change.field] : [],
		),
	);
	return writtenFields(entry).filter((field) => !edited.has(field));
};

export const mergeReport = (entry: MergeEntry): MergeReport => {
	const later = entry.changedDuring ?? [];
	return {
		action: 'merge',
		dryRun: false,
		mergeId: entry.id,
		keptId: entry.keptId,
		closedId: entry.closedId,
		fields: untouched(entry, later),
		references: countsOf(entry.moved),
		later,
	};
};

export const undoReport = (
	entry: MergeEntry,
	later: LaterChange[],
	dryRun: boolean,
): UndoReport => ({
	action: 'undo',
	dryRun,
	mergeId: entry.id,
	keptId: entry.keptId,
	closedId: entry.closedId,
	fields: untouched(entry, later),
	references: countsOf(entry.moved),
	later,
});

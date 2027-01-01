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
	/** The fields of the kept record that change. */
	fields: string[];
	/** How many references move, per kind. */
	references: Record<string, number>;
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

export const mergeReport = (entry: MergeEntry): MergeReport => ({
	action: 'merge',
	dryRun: false,
	mergeId: entry.id,
	keptId: entry.keptId,
	closedId: entry.closedId,
	fields: writtenFields(entry),
	references: countsOf(entry.moved),
});

export const undoReport = (
	entry: MergeEntry,
	later: LaterChange[],
	dryRun: boolean,
): UndoReport => {
	const edited = new Set(
		later.flatMap((change) =>
			change.type === 'field' && change.record === 'kept' ? [change.field] : [],
		),
	);
	return {
		action: 'undo',
		dryRun,
		mergeId: entry.id,
		keptId: entry.keptId,
		closedId: entry.closedId,
		fields: writtenFields(entry).filter((field) => !edited.has(field)),
		references: countsOf(entry.moved),
		later,
	};
};

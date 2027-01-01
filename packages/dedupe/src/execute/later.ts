import { type Context, loadRecord, sourceOf } from './context';
import type { LaterChange, MergeEntry } from './entry';
import { sameSlot, slotOf } from './snapshot';

/**
 * The fields of both records that hold neither their value from before the
 * merge nor the one it writes.
 */
export const laterFields = async <R extends object>(
	context: Context<R>,
	entry: MergeEntry,
): Promise<LaterChange[]> => {
	const changes: LaterChange[] = [];
	const sides = [
		['kept', entry.keptId],
		['closed', entry.closedId],
	] as const;
	for (const [side, id] of sides) {
		const { record } = await loadRecord(context, id);
		for (const [field, before] of Object.entries(entry.before[side])) {
			const now = slotOf(record, field);
			const written = side === 'kept' ? entry.after[field] : undefined;
			if (!sameSlot(now, before) && !(written && sameSlot(now, written)))
				changes.push({ type: 'field', record: side, field });
		}
	}
	return changes;
};

/**
 * What happened to both records since the merge: those fields, and references
 * the kept record got since. An undo leaves all of it in place.
 */
export const laterChanges = async <R extends object>(
	context: Context<R>,
	entry: MergeEntry,
): Promise<LaterChange[]> => {
	const changes = await laterFields(context, entry);
	for (const [kind, held] of Object.entries(entry.held)) {
		const known = new Set([...held, ...(entry.moved[kind] ?? [])]);
		for (const id of await sourceOf(context, kind).list(entry.keptId))
			if (!known.has(id)) changes.push({ type: 'reference', kind, id });
	}
	return changes;
};

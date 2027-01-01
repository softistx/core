import { type Context, loadRecord, sourceOf } from './context';
import type { MergeEntry } from './entry';
import { laterChanges } from './later';
import type { Guard } from './lease';
import { isNoop, patchOf, writtenFields } from './snapshot';

/** The steps of an undo. Each may run again. */
export const runBackward = async <R extends object>(
	context: Context<R>,
	entry: MergeEntry,
	guard: Guard,
): Promise<void> => {
	const { store, journal, clock } = context.ports;
	// Every source the journal names must be there before the first write.
	const moves = Object.entries(entry.moved).map(
		([kind, ids]) => [sourceOf(context, kind), ids] as const,
	);
	entry.status = 'undoing';
	await guard();
	await journal.save(entry);
	for (const [source, ids] of moves) {
		await guard();
		await source.move(ids, entry.keptId, entry.closedId);
	}
	const { record } = await loadRecord(context, entry.keptId);
	const patch = patchOf(
		record,
		writtenFields(entry),
		entry.after,
		entry.before.kept,
	);
	if (!isNoop(patch)) {
		await guard();
		await store.write(entry.keptId, patch);
	}
	// Last: the closed record is not used while it is half restored.
	await guard();
	await store.reopen(entry.closedId);
	entry.later = await laterChanges(context, entry);
	entry.status = 'undone';
	entry.undoneAt = clock.now();
	await guard();
	await journal.save(entry);
};

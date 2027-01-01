import { type Context, loadRecord } from './context';
import type { MergeEntry } from './entry';
import type { Guard } from './lease';
import { isNoop, patchOf, writtenFields } from './snapshot';

const moveReferences = async <R extends object>(
	context: Context<R>,
	entry: MergeEntry,
	guard: Guard,
): Promise<void> => {
	const { journal, references } = context.ports;
	for (const source of references) {
		// What the kept record already held stays out: an undo would take it.
		const held = new Set(entry.held[source.kind]);
		const ids = [
			...new Set([
				...(entry.moved[source.kind] ?? []),
				...(await source.list(entry.closedId)),
			]),
		].filter((id) => !held.has(id));
		if (ids.length === 0) continue;
		// Written down before they move, so that an undo knows them all.
		entry.moved[source.kind] = ids;
		await guard();
		await journal.save(entry);
		await guard();
		await source.move(ids, entry.closedId, entry.keptId);
	}
};

/** The steps of a merge after its journal entry. Each may run again. */
export const runForward = async <R extends object>(
	context: Context<R>,
	entry: MergeEntry,
	guard: Guard,
): Promise<void> => {
	const { store, journal, clock } = context.ports;
	await guard();
	await store.close(entry.closedId, entry.keptId);
	const { record } = await loadRecord(context, entry.keptId);
	const patch = patchOf(
		record,
		writtenFields(entry),
		entry.before.kept,
		entry.after,
	);
	if (!isNoop(patch)) {
		await guard();
		await store.write(entry.keptId, patch);
	}
	await moveReferences(context, entry, guard);
	entry.status = 'merged';
	entry.finishedAt = clock.now();
	await guard();
	await journal.save(entry);
};

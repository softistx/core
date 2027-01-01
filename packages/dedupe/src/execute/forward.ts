import type { Context } from './context';
import type { MergeEntry } from './entry';
import { laterFields } from './later';
import type { Guard } from './lease';
import { writeKept } from './write';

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
	await writeKept(context, entry, guard, entry.before.kept, entry.after);
	await moveReferences(context, entry, guard);
	// Read last: an edit made while the merge ran is there to be sorted.
	entry.changedDuring = await laterFields(context, entry);
	entry.status = 'merged';
	entry.finishedAt = clock.now();
	await guard();
	await journal.save(entry);
};

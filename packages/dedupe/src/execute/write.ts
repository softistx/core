import { DedupeError } from '../errors';
import { type Context, loadRecord } from './context';
import type { MergeEntry, Snapshot } from './entry';
import type { Guard } from './lease';
import { isNoop, patchOf, writtenFields } from './snapshot';

const TRIES = 5;

/**
 * Writes `to` over the fields of the kept record that still hold `from`. A
 * refused write means the record was edited since it was read: it is read
 * again, so that the edit stays.
 */
export const writeKept = async <R extends object>(
	context: Context<R>,
	entry: MergeEntry,
	guard: Guard,
	from: Snapshot,
	to: Snapshot,
): Promise<void> => {
	for (let attempt = 0; attempt < TRIES; attempt += 1) {
		const { record, version } = await loadRecord(context, entry.keptId);
		const patch = patchOf(record, writtenFields(entry), from, to);
		if (isNoop(patch)) return;
		await guard();
		if (await context.ports.store.write(entry.keptId, patch, version)) return;
	}
	throw new DedupeError(
		'RECORD_BUSY',
		'the kept record changed at every write: call resume(mergeId) once it is quieter',
		{ mergeId: entry.id },
	);
};

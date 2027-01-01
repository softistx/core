import { canonical } from '../merge/value';
import type { MergeEntry, Slot, Snapshot } from './entry';
import type { FieldPatch } from './ports';

export const slotOf = (record: object, field: string): Slot =>
	Object.hasOwn(record, field)
		? { present: true, value: (record as Record<string, unknown>)[field] }
		: { present: false };

export const snapshotOf = (
	record: object,
	fields: readonly string[],
): Snapshot =>
	Object.fromEntries(fields.map((field) => [field, slotOf(record, field)]));

export const sameSlot = (a: Slot, b: Slot): boolean =>
	canonical(a) === canonical(b);

/** The fields of the kept record that the merge changes. */
export const writtenFields = (entry: MergeEntry): string[] =>
	Object.keys(entry.after);

/**
 * Writes `to` over each field that still holds `from`. A field that holds
 * anything else was edited since, and is left as it is.
 */
export const patchOf = (
	record: object,
	fields: readonly string[],
	from: Snapshot,
	to: Snapshot,
): FieldPatch => {
	const patch: FieldPatch = { set: {}, unset: [] };
	for (const field of fields) {
		const source = from[field];
		const target = to[field];
		if (!source || !target || !sameSlot(slotOf(record, field), source))
			continue;
		if (target.present) patch.set[field] = target.value;
		else patch.unset.push(field);
	}
	return patch;
};

export const isNoop = (patch: FieldPatch): boolean =>
	patch.unset.length === 0 && Object.keys(patch.set).length === 0;

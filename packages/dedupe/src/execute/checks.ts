import { DedupeError } from '../errors';
import type { MergePlan } from '../merge/types';
import { type Context, loadRecord } from './context';
import type { MergeEntry } from './entry';
import { writtenFields } from './snapshot';

const ended = (entry: MergeEntry): boolean =>
	entry.status === 'merged' || entry.status === 'undone';

/** A merge or an undo that stopped half way blocks both of its records. */
export const requireNoneUnfinished = async <R extends object>(
	context: Context<R>,
	ids: readonly string[],
	except?: string,
): Promise<void> => {
	for (const id of ids) {
		const open = (await context.ports.journal.list(id)).find(
			(entry) => entry.id !== except && !ended(entry),
		);
		if (open)
			throw new DedupeError(
				'MERGE_UNFINISHED',
				'a merge or an undo of one of these records stopped half way: resume(mergeId) first',
				{ mergeId: open.id },
			);
	}
};

/**
 * Reads both records again and plans again: nothing is taken from the plan
 * given but the choices it holds.
 */
export const checkPlan = async <R extends object>(
	context: Context<R>,
	plan: MergePlan,
) => {
	const { merger } = context;
	const ids = [plan.keptId, plan.closedId];
	await requireNoneUnfinished(context, ids);
	const kept = await loadRecord(context, plan.keptId);
	const closed = await loadRecord(context, plan.closedId);
	if (kept.mergedInto || closed.mergedInto)
		throw new DedupeError(
			'RECORD_CLOSED',
			'one of these records was already merged into another: plan with the record it points to',
		);
	const changed = [kept, closed].some(
		({ record }) =>
			merger.revision(record) !== plan.revisions[merger.id(record)],
	);
	if (changed)
		throw new DedupeError(
			'STALE_PLAN',
			'a record changed since it was planned: call planMerge again with the records the store gives',
		);
	const fresh = merger.planMerge(kept.record, closed.record, {
		keep: plan.keptId,
		take: Object.fromEntries(
			plan.fields
				.filter((field) => field.kind === 'conflict')
				.map((field) => [field.field, field.from]),
		),
	});
	if (fresh.refusals.length > 0)
		throw new DedupeError(
			'REFUSED',
			'the rules of the application refuse this merge: see refusals',
			{ refusals: fresh.refusals },
		);
	return { plan: fresh, kept: kept.record, closed: closed.record };
};

/**
 * Refuses an undo that a later merge stands on: the kept record is closed, or
 * a later merge into it wrote a field this one wrote.
 */
export const requireUndoOrder = async <R extends object>(
	context: Context<R>,
	entry: MergeEntry,
): Promise<void> => {
	const kept = await loadRecord(context, entry.keptId);
	const entries = await context.ports.journal.list(entry.keptId);
	const mine = new Set(writtenFields(entry));
	const inTheWay = entries.find(
		(other) =>
			other.status !== 'undone' &&
			(kept.mergedInto
				? other.closedId === entry.keptId
				: other.follows.includes(entry.id) &&
					writtenFields(other).some((field) => mine.has(field))),
	);
	if (kept.mergedInto || inTheWay)
		throw new DedupeError(
			'UNDO_OUT_OF_ORDER',
			'a later merge stands on this one: undo that merge first',
			inTheWay ? { mergeId: inTheWay.id } : {},
		);
};

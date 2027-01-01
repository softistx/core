import { DedupeError } from '../errors';
import type { MergePlan } from '../merge/types';
import { checkPlan } from './checks';
import type { Context } from './context';
import type { MergeEntry } from './entry';
import { sameSlot, slotOf, snapshotOf } from './snapshot';

const listAll = async <R extends object>(
	context: Context<R>,
	recordId: string,
): Promise<Record<string, string[]>> => {
	const lists: Record<string, string[]> = {};
	for (const source of context.ports.references)
		lists[source.kind] = [...(await source.list(recordId))];
	return lists;
};

/**
 * Checks the plan against the records as they are and writes nothing: answers
 * the journal entry a merge would start with, and what it would move.
 */
export const prepare = async <R extends object>(
	context: Context<R>,
	asked: MergePlan,
) => {
	const { plan, kept, closed } = await checkPlan(context, asked);
	const { fields } = context.merger;
	const before = {
		kept: snapshotOf(kept, fields),
		closed: snapshotOf(closed, fields),
	};
	const after = Object.fromEntries(
		plan.fields
			.filter((field) => field.from === plan.closedId)
			.map((field) => [field.field, slotOf(closed, field.field)] as const)
			.filter(([field, slot]) => {
				const held = before.kept[field];
				return held && !sameSlot(held, slot);
			}),
	);
	const follows = (await context.ports.journal.list(plan.keptId))
		.filter((entry) => entry.status !== 'undone')
		.map((entry) => entry.id);
	const held = await listAll(context, plan.keptId);
	const toMove = await listAll(context, plan.closedId);
	for (const [kind, ids] of Object.entries(toMove)) {
		const known = new Set(held[kind]);
		if (ids.some((id) => known.has(id)))
			throw new DedupeError(
				'AMBIGUOUS_REFERENCE',
				`references "${kind}": one id refers to both records, so an undo could not tell them apart: give each reference its own id`,
			);
	}
	const entry: MergeEntry = {
		id: context.newId(),
		keptId: plan.keptId,
		closedId: plan.closedId,
		status: 'merging',
		startedAt: context.ports.clock.now(),
		follows,
		before,
		after,
		held,
		moved: {},
	};
	return { entry, toMove };
};

import { randomUUID } from 'node:crypto';
import { DedupeError } from '../errors';
import type { MergePlan, Merger } from '../merge/types';
import { runBackward } from './backward';
import { requireNoneUnfinished, requireUndoOrder } from './checks';
import type { Context } from './context';
import type { MergeEntry } from './entry';
import { runForward } from './forward';
import { laterChanges } from './later';
import { withLease } from './lease';
import type { MergePorts } from './ports';
import { prepare } from './prepare';
import {
	countsOf,
	type MergeReport,
	mergeReport,
	type UndoReport,
	undoReport,
} from './report';
import { writtenFields } from './snapshot';

export interface ExecutorOptions {
	/** How long the lease lasts after each write. Default 60 000 ms. */
	leaseMs?: number;
	/** Ids of merges and of lease holders. Default `randomUUID`. */
	newId?: () => string;
}

export interface RunOptions {
	/** Write. Without it the call is a dry run. */
	apply?: boolean;
}

export interface MergeExecutor {
	execute(plan: MergePlan, options?: RunOptions): Promise<MergeReport>;
	/** Finishes a merge or an undo that stopped half way. */
	resume(mergeId: string): Promise<MergeReport | UndoReport>;
	undo(mergeId: string, options?: RunOptions): Promise<UndoReport>;
}

const entryOf = async <R extends object>(
	context: Context<R>,
	mergeId: string,
): Promise<MergeEntry> => {
	const entry = await context.ports.journal.get(mergeId);
	if (!entry)
		throw new DedupeError(
			'MERGE_NOT_FOUND',
			'the journal has no such merge: give the mergeId of a report or of journal.list(recordId)',
		);
	return entry;
};

/** Runs `work` on the entry as it is once both of its records are held. */
const onEntry = async <R extends object, T>(
	context: Context<R>,
	mergeId: string,
	work: (entry: MergeEntry, guard: () => Promise<void>) => Promise<T>,
): Promise<T> => {
	const { keptId, closedId } = await entryOf(context, mergeId);
	return withLease(context, [keptId, closedId], async (guard) =>
		work(await entryOf(context, mergeId), guard),
	);
};

const execute = async <R extends object>(
	context: Context<R>,
	plan: MergePlan,
	apply: boolean,
): Promise<MergeReport> => {
	if (!apply) {
		const { entry, toMove } = await prepare(context, plan);
		return {
			action: 'merge',
			dryRun: true,
			keptId: entry.keptId,
			closedId: entry.closedId,
			fields: writtenFields(entry),
			references: countsOf(toMove),
			later: [],
		};
	}
	return withLease(context, [plan.keptId, plan.closedId], async (guard) => {
		const { entry } = await prepare(context, plan);
		await guard();
		await context.ports.journal.create(entry);
		await runForward(context, entry, guard);
		return mergeReport(entry);
	});
};

const checkUndo = async <R extends object>(
	context: Context<R>,
	entry: MergeEntry,
): Promise<void> => {
	await requireNoneUnfinished(
		context,
		[entry.keptId, entry.closedId],
		entry.id,
	);
	await requireUndoOrder(context, entry);
};

const undo = async <R extends object>(
	context: Context<R>,
	mergeId: string,
	apply: boolean,
): Promise<UndoReport> => {
	if (!apply) {
		const entry = await entryOf(context, mergeId);
		if (entry.status === 'undone')
			return undoReport(entry, entry.later ?? [], true);
		await checkUndo(context, entry);
		return undoReport(entry, await laterChanges(context, entry), true);
	}
	return onEntry(context, mergeId, async (entry, guard) => {
		if (entry.status !== 'undone') {
			await checkUndo(context, entry);
			await runBackward(context, entry, guard);
		}
		return undoReport(entry, entry.later ?? [], false);
	});
};

const resume = <R extends object>(
	context: Context<R>,
	mergeId: string,
): Promise<MergeReport | UndoReport> =>
	onEntry(context, mergeId, async (entry, guard) => {
		if (entry.status === 'merging') await runForward(context, entry, guard);
		if (entry.status === 'undoing') await runBackward(context, entry, guard);
		return entry.status === 'undone'
			? undoReport(entry, entry.later ?? [], false)
			: mergeReport(entry);
	});

/** Merges and undoes through the ports of the application. */
export const createMergeExecutor = <R extends object>(
	merger: Merger<R>,
	ports: MergePorts<R>,
	options: ExecutorOptions = {},
): MergeExecutor => {
	const leaseMs = options.leaseMs ?? 60_000;
	if (!(Number.isFinite(leaseMs) && leaseMs > 0))
		throw new DedupeError('INVALID_MERGE', 'leaseMs: give a number above 0');
	const kinds = ports.references.map((source) => source.kind);
	const twice = kinds.find((kind, index) => kinds.indexOf(kind) !== index);
	if (twice !== undefined)
		throw new DedupeError(
			'INVALID_MERGE',
			`references: give one source per kind, "${twice}" has two`,
		);
	const context = {
		merger,
		ports,
		leaseMs,
		newId: options.newId ?? randomUUID,
	};
	return {
		execute: (plan, run) => execute(context, plan, run?.apply === true),
		resume: (mergeId) => resume(context, mergeId),
		undo: (mergeId, run) => undo(context, mergeId, run?.apply === true),
	};
};

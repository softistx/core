import { DedupeError } from '../errors';
import type {
	MergeConfig,
	MergePlan,
	PlannedField,
	PlanOptions,
} from './types';
import { canonical, isEmpty } from './value';

type Values = Record<string, unknown>;

const fieldOf = <R>(record: R, field: string): unknown =>
	(record as Values)[field];

const filled = <R>(fields: readonly string[], record: R): number =>
	fields.filter((field) => !isEmpty(fieldOf(record, field))).length;

/** The most complete record; on a tie, the one whose id sorts first. */
const propose = <R>(
	fields: readonly string[],
	[a, idA]: [R, string],
	[b, idB]: [R, string],
): string => {
	const difference = filled(fields, a) - filled(fields, b);
	if (difference !== 0) return difference > 0 ? idA : idB;
	return idA < idB ? idA : idB;
};

export const planPair = <R extends object>(
	config: MergeConfig<R>,
	revision: (record: R) => string,
	a: R,
	b: R,
	options: PlanOptions,
): MergePlan => {
	const idA = config.id(a);
	const idB = config.id(b);
	if (idA === idB)
		throw new DedupeError(
			'SAME_RECORD',
			'planMerge: give two different records',
		);
	const proposedKeptId = propose(config.fields, [a, idA], [b, idB]);
	const keptId = options.keep ?? proposedKeptId;
	if (keptId !== idA && keptId !== idB)
		throw new DedupeError(
			'INVALID_CHOICE',
			'keep: give the id of one of the two records',
		);
	const [kept, closed] = keptId === idA ? [a, b] : [b, a];
	const closedId = keptId === idA ? idB : idA;

	const fields: PlannedField[] = [];
	for (const field of config.fields) {
		const mine = fieldOf(kept, field);
		const theirs = fieldOf(closed, field);
		const none = isEmpty(mine);
		const other = isEmpty(theirs);
		if ((none && other) || canonical(mine) === canonical(theirs)) continue;
		if (none || other)
			fields.push({ field, kind: 'fill', from: none ? closedId : keptId });
		else fields.push({ field, kind: 'conflict', from: keptId });
	}
	for (const [field, from] of Object.entries(options.take ?? {})) {
		const planned = fields.find((entry) => entry.field === field);
		if (planned?.kind !== 'conflict' || (from !== keptId && from !== closedId))
			throw new DedupeError(
				'INVALID_CHOICE',
				`take.${field}: choose a field that is a conflict, and the id of one of the two records`,
			);
		planned.from = from;
	}

	return {
		keptId,
		closedId,
		proposedKeptId,
		fields,
		refusals: (config.rules ?? [])
			.filter((rule) => rule.refuses(kept, closed))
			.map((rule) => rule.code),
		revisions: { [keptId]: revision(kept), [closedId]: revision(closed) },
	};
};

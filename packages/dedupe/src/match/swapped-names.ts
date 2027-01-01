import { compareText } from '../compare/text';
import type { Values } from '../record/read';
import type { FieldOutcome } from './compare-fields';

/** What a swapped match is worth beside a straight one. */
const SWAPPED = 0.95;

/**
 * Compares the two name fields crosswise and keeps that reading when it is
 * better than the straight one. Both fields then get the same similarity, so
 * the score does not depend on which record came first.
 */
export const applySwappedNames = <R>(
	outcomes: readonly FieldOutcome<R>[],
	names: { first: string; last: string },
	a: Values,
	b: Values,
): FieldOutcome<R>[] => {
	const values = [
		[a.get(names.first), b.get(names.last)],
		[a.get(names.last), b.get(names.first)],
	];
	if (values.some(([x, y]) => !x || !y)) return [...outcomes];
	const crossed = values.map(([x, y]) => compareText(x ?? '', y ?? ''));
	if (crossed.some((outcome) => outcome.difference === 'different'))
		return [...outcomes];
	const isName = (name: string) => name === names.first || name === names.last;
	const straight = outcomes.reduce(
		(sum, { field, outcome }) =>
			isName(field.name) ? sum + (outcome?.similarity ?? 0) : sum,
		0,
	);
	const total = crossed.reduce((sum, { similarity }) => sum + similarity, 0);
	const similarity = (total / crossed.length) * SWAPPED;
	if (similarity * crossed.length <= straight) return [...outcomes];
	const equal = crossed.every((outcome) => outcome.difference === 'same');
	return outcomes.map((entry) =>
		isName(entry.field.name)
			? {
					field: entry.field,
					outcome: { difference: 'swapped', similarity },
					equal,
				}
			: entry,
	);
};

import { COMPARERS } from '../compare';
import type { Outcome } from '../compare/outcome';
import type { Field, Values } from '../record/read';

/** One field of a pair; `null` when one record has no value. */
export interface FieldOutcome<R> {
	field: Field<R>;
	outcome: Outcome | null;
	/** The two values are equal, straight or crosswise. */
	equal: boolean;
}

export const compareFields = <R>(
	fields: readonly Field<R>[],
	a: Values,
	b: Values,
): FieldOutcome<R>[] =>
	fields.map((field) => {
		const x = a.get(field.name) ?? '';
		const y = b.get(field.name) ?? '';
		if (x === '' || y === '') return { field, outcome: null, equal: false };
		const outcome = COMPARERS[field.spec.compare].compare(x, y);
		return { field, outcome, equal: outcome.difference === 'same' };
	});

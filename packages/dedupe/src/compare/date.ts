import { editDistance } from './distance';
import { DIFFERENT, type Outcome, SAME } from './outcome';

/**
 * Two `YYYY-MM-DD` dates. Day and month written the other way round is
 * `swapped`; one digit wrong, or two neighbours inverted, is `typo`. A `Date`
 * reaches here as its UTC day, with no guess about a time zone: one built at
 * local midnight east of UTC is the day before, so give such a field a `get`
 * that answers `YYYY-MM-DD`.
 */
export const compareDate = (a: string, b: string): Outcome => {
	if (a === b) return SAME;
	const [yearA, monthA, dayA] = a.split('-');
	const [yearB, monthB, dayB] = b.split('-');
	if (yearA === yearB && monthA === dayB && dayA === monthB)
		return { difference: 'swapped', similarity: 0.8 };
	return editDistance(a, b) === 1
		? { difference: 'typo', similarity: 0.6 }
		: DIFFERENT;
};

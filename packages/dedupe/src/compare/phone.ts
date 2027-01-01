import { DIFFERENT, type Outcome, SAME } from './outcome';

/** Fewest digits a national number must share with an international one. */
const SHORTEST_NATIONAL = 8;

/**
 * Two normalised numbers. A national number is the same as an international
 * one that ends with it, its trunk zero aside. A number one digit away is
 * another number.
 */
export const comparePhone = (a: string, b: string): Outcome => {
	if (a === b) return SAME;
	const aInternational = a.startsWith('+');
	if (aInternational === b.startsWith('+')) return DIFFERENT;
	const [international, national] = aInternational ? [a, b] : [b, a];
	const core = national.replace(/^0+/, '');
	return core.length >= SHORTEST_NATIONAL && international.endsWith(core)
		? SAME
		: DIFFERENT;
};

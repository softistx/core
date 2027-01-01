import type { Difference } from '../types';

/** What a comparison of two present values answers. */
export interface Outcome {
	difference: Exclude<Difference, 'missing'>;
	/** 0 to 1. */
	similarity: number;
}

export const SAME: Outcome = { difference: 'same', similarity: 1 };
export const DIFFERENT: Outcome = { difference: 'different', similarity: 0 };

/** For the comparisons with no tolerance: `exact` and `identifier`. */
export const compareExact = (a: string, b: string): Outcome =>
	a === b ? SAME : DIFFERENT;

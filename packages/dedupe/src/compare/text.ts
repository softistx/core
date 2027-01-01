import { editDistance } from './distance';
import { DIFFERENT, type Outcome, SAME } from './outcome';

/** One edit from 4 characters, two from 8; shorter texts must be the same. */
const allowedEdits = (length: number): number => {
	if (length >= 8) return 2;
	return length >= 4 ? 1 : 0;
};

/** Typo tolerant comparison of two normalised texts. Spaces do not count. */
export const compareText = (a: string, b: string): Outcome => {
	const x = a.replaceAll(' ', '');
	const y = b.replaceAll(' ', '');
	if (x === y) return SAME;
	const lengths = [[...x].length, [...y].length];
	const distance = editDistance(x, y);
	if (distance > allowedEdits(Math.min(...lengths))) return DIFFERENT;
	return {
		difference: 'typo',
		similarity: 1 - distance / Math.max(...lengths),
	};
};

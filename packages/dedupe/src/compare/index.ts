import {
	normaliseDate,
	normaliseExact,
	normaliseIdentifier,
	normalisePhone,
	normaliseText,
} from '../normalise';
import type { Comparison } from '../types';
import { compareDate } from './date';
import { compareExact, type Outcome } from './outcome';
import { comparePhone } from './phone';
import { compareText } from './text';

interface Comparer {
	normalise: (value: string) => string;
	compare: (a: string, b: string) => Outcome;
}

/** What each declared comparison does. */
export const COMPARERS: Record<Comparison, Comparer> = {
	exact: { normalise: normaliseExact, compare: compareExact },
	text: { normalise: normaliseText, compare: compareText },
	date: { normalise: normaliseDate, compare: compareDate },
	phone: { normalise: normalisePhone, compare: comparePhone },
	identifier: { normalise: normaliseIdentifier, compare: compareExact },
};

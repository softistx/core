import { type Field, readValues } from '../record/read';
import type { Match, Thresholds } from '../types';
import { compareFields, type FieldOutcome } from './compare-fields';
import { levelOf } from './level';
import { applySwappedNames } from './swapped-names';

export interface Scoring<R> {
	fields: readonly Field<R>[];
	names: { first: string; last: string } | undefined;
	thresholds: Thresholds;
	coverage: Thresholds;
}

const round = (value: number): number => Math.round(value * 10_000) / 10_000;

const weigh = <R>(outcomes: readonly FieldOutcome<R>[]) => {
	let total = 0;
	let compared = 0;
	let earned = 0;
	for (const { field, outcome } of outcomes) {
		total += field.spec.weight;
		if (!outcome) continue;
		compared += field.spec.weight;
		earned += field.spec.weight * outcome.similarity;
	}
	return {
		score: compared === 0 ? 0 : round(earned / compared),
		coverage: round(compared / total),
	};
};

export const scorePair = <R extends object>(
	scoring: Scoring<R>,
	a: R,
	b: R,
): Match => {
	const { fields, names } = scoring;
	const left = readValues(fields, a);
	const right = readValues(fields, b);
	const straight = compareFields(fields, left, right);
	const outcomes = names
		? applySwappedNames(straight, names, left, right)
		: straight;
	const reasons = outcomes.map(({ field, outcome }) => ({
		field: field.name,
		difference: outcome?.difference ?? ('missing' as const),
	}));
	const { score, coverage } = weigh(outcomes);
	const ruledOut = outcomes.some(
		({ field, outcome }) =>
			field.spec.rulesOut === true && outcome?.difference === 'different',
	);
	if (ruledOut) return { score: 0, level: 'none', coverage, ruledOut, reasons };
	const strongAllowed = outcomes.every(
		({ field, equal }) =>
			equal || !(field.spec.requiredForStrong || field.name === names?.first),
	);
	const level = levelOf({
		score,
		coverage,
		strongAllowed,
		thresholds: scoring.thresholds,
		minimumCoverage: scoring.coverage,
	});
	return { score, level, coverage, ruledOut, reasons };
};

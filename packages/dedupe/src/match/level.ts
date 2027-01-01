import type { MatchLevel, Thresholds } from '../types';

export interface LevelInput {
	score: number;
	coverage: number;
	/** Every field required for a strong match holds the same value. */
	strongAllowed: boolean;
	thresholds: Thresholds;
	minimumCoverage: Thresholds;
}

export const levelOf = ({
	score,
	coverage,
	strongAllowed,
	thresholds,
	minimumCoverage,
}: LevelInput): MatchLevel => {
	if (score <= 0 || coverage < minimumCoverage.possible) return 'none';
	if (score < thresholds.possible) return 'none';
	return strongAllowed &&
		score >= thresholds.strong &&
		coverage >= minimumCoverage.strong
		? 'strong'
		: 'possible';
};

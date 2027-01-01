import { describe, expect, test } from 'bun:test';
import { type LevelInput, levelOf } from './level';

const input: LevelInput = {
	score: 1,
	coverage: 1,
	strongAllowed: true,
	thresholds: { possible: 0.7, strong: 0.9 },
	minimumCoverage: { possible: 0.3, strong: 0.6 },
};

describe('levelOf', () => {
	test.each([
		[{}, 'strong'],
		[{ score: 0.8 }, 'possible'],
		[{ score: 0.6 }, 'none'],
		[{ coverage: 0.5 }, 'possible'],
		[{ coverage: 0.2 }, 'none'],
		[{ strongAllowed: false }, 'possible'],
	] satisfies [Partial<LevelInput>, string][])('%j is %s', (change, level) => {
		expect(levelOf({ ...input, ...change })).toBe(level as 'none');
	});

	test('nothing in common is never a match', () => {
		expect(
			levelOf({
				...input,
				score: 0,
				thresholds: { possible: 0, strong: 0 },
			}),
		).toBe('none');
	});
});

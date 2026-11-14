import { describe, expect, test } from 'bun:test';
import {
	actionUsesIn,
	bunPinsIn,
	classify,
	dockerImagesIn,
	floorOf,
	isRegistryRange,
	stepOf,
} from './lib/outdated';

const satisfies = Bun.semver.satisfies;

describe('floorOf', () => {
	test('reads the lowest version and ignores upper bounds', () => {
		expect(floorOf('^1.2.3')).toBe('1.2.3');
		expect(floorOf('~6.0.3')).toBe('6.0.3');
		expect(floorOf('>=0.1.0 <1')).toBe('0.1.0');
		expect(floorOf('^4 || ^5')).toBe('5.0.0');
		expect(floorOf('1.2')).toBe('1.2.0');
	});
});

describe('isRegistryRange', () => {
	test('skips workspace, file, git and tag specs', () => {
		for (const range of [
			'workspace:*',
			'file:../x',
			'github:a/b',
			'*',
			'latest',
			'a/b',
		])
			expect(isRegistryRange(range)).toBe(false);
		expect(isRegistryRange('^1.0.0')).toBe(true);
	});
});

describe('stepOf', () => {
	test('sizes the step, a 0.x minor counting as minor', () => {
		expect(stepOf('1.2.3', '1.2.3')).toBe('none');
		expect(stepOf('1.2.3', '1.2.9')).toBe('patch');
		expect(stepOf('1.2.3', '1.3.0')).toBe('minor');
		expect(stepOf('1.2.3', '2.0.0')).toBe('major');
		expect(stepOf('0.4.1', '0.4.2')).toBe('patch');
		expect(stepOf('0.4.1', '0.5.0')).toBe('minor');
		expect(stepOf('0.4.1', '1.0.0')).toBe('major');
		expect(stepOf('2.0.0', '1.9.0')).toBe('none');
	});
});

describe('classify', () => {
	test('a locked version behind the latest inside the range is a patch or minor', () => {
		expect(classify('^1.2.0', '1.2.9', '1.2.1', satisfies)).toEqual({
			class: 'patch',
			admitted: true,
			current: '1.2.1',
		});
	});
	test('a 0.x minor step is a minor, 0.x to 1.0 a major, `<1` a ceiling', () => {
		expect(classify('^0.4.1', '0.5.0', undefined, satisfies)?.class).toBe(
			'minor',
		);
		expect(classify('^0.4.1', '1.0.0', undefined, satisfies)?.class).toBe(
			'major',
		);
		expect(classify('>=0.4.1 <1', '1.0.0', undefined, satisfies)?.class).toBe(
			'ceiling',
		);
	});
	test('a range that excludes the latest, with an upper bound, is a ceiling', () => {
		expect(classify('>=1 <2', '3.0.0', undefined, satisfies)?.class).toBe(
			'ceiling',
		);
		expect(classify('<1', '1.4.0', undefined, satisfies)?.class).toBe(
			'ceiling',
		);
	});
	test('a caret range that excludes the latest is a major', () => {
		expect(classify('^6.0.3', '7.0.2', '6.0.3', satisfies)?.class).toBe(
			'major',
		);
	});
	test('nothing is returned when current', () => {
		expect(classify('^1.2.0', '1.2.0', '1.2.0', satisfies)).toBeUndefined();
	});
});

describe('text scanners', () => {
	test('Bun pins', () => {
		expect(
			bunPinsIn('with:\n  bun-version: 1.4.4\nFROM oven/bun:1.4.3-alpine'),
		).toEqual(['1.4.4', '1.4.3']);
		expect(
			bunPinsIn('bun-version-file: package.json\nbun-version: latest'),
		).toEqual([]);
	});
	test('actions', () => {
		expect(
			actionUsesIn('steps:\n  - uses: actions/checkout@v4\n  - uses: ./local'),
		).toEqual(['actions/checkout@v4']);
	});
	test('docker images', () => {
		expect(
			dockerImagesIn(
				'services:\n  db:\n    image: mongo:8.0\n  c:\n    image: redis\nFROM oven/bun:1\nFROM node:22 AS b',
			),
		).toEqual(['mongo:8.0', 'node:22']);
	});
});

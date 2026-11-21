/**
 * What is behind its latest version in a repository: pure parsing and
 * classification, no network and no file access, so the spec can pin it.
 * `scripts/workflow/outdated.ts` does the reading and the registry lookups.
 */

export type Kind = 'npm' | 'bun' | 'action' | 'docker';
export type Class = 'patch' | 'minor' | 'major' | 'ceiling' | 'manual';

export interface Item {
	readonly kind: Kind;
	readonly name: string;
	/** Where it is declared: a `package.json` section, or a workflow, action or Dockerfile. */
	readonly section: string;
	readonly files: readonly string[];
	/** The declared range or pin, as written. */
	readonly range: string;
	/** The version in use: the locked one when it satisfies the range, else the range's floor. */
	readonly current: string;
	readonly latest?: string;
	readonly class: Class;
	/** True when the range already admits `latest`: `bun update <name>` is enough, no range edit. */
	readonly admitted?: boolean;
	/** `@nxgt/*`, `@alxia/*`, `@softistx/*`: bumped under "Every consumer bumps", whatever the class. */
	readonly inHouse: boolean;
}

export const IN_HOUSE_SCOPES = ['@nxgt/', '@alxia/', '@softistx/'] as const;

export function isInHouse(name: string): boolean {
	return IN_HOUSE_SCOPES.some((scope) => name.startsWith(scope));
}

const VERSION = /^(\d+)(?:\.(\d+))?(?:\.(\d+))?/;

/** The lowest version a range names, ignoring its `<` / `<=` upper bounds: `^1.2` -> `1.2.0`. */
export function floorOf(range: string): string | undefined {
	const last = range.split('||').pop()?.trim() ?? '';
	for (const token of last.split(/\s+/)) {
		if (token.startsWith('<')) continue;
		const match = VERSION.exec(token.replace(/^[\^~>=v]+/, ''));
		if (match) return `${match[1]}.${match[2] ?? '0'}.${match[3] ?? '0'}`;
	}
	return hasUpperBound(range) ? '0.0.0' : undefined;
}

/** True when the range sets an upper bound (`<1`, `>=0.1.0 <1`, `<=2`). */
export function hasUpperBound(range: string): boolean {
	return /(^|\s)<=?\s*\d/.test(range.split('||').pop() ?? '');
}

/** Specs that are not registry ranges: workspace, file, git, tags, catalogs. */
export function isRegistryRange(range: string): boolean {
	if (
		/^(workspace|file|link|portal|catalog|npm|git|github|http|https):/.test(
			range,
		)
	)
		return false;
	if (range === '*' || range === 'latest' || range === '' || range === 'next')
		return false;
	if (range.includes('/') && !range.includes(' ')) return false;
	return floorOf(range) !== undefined;
}

function parts(version: string): [number, number, number] {
	const match = VERSION.exec(version);
	return [
		Number(match?.[1] ?? 0),
		Number(match?.[2] ?? 0),
		Number(match?.[3] ?? 0),
	];
}

/**
 * The size of the step from `current` to `latest`. A pre-1.0 minor step
 * (0.x -> 0.y) counts as `minor` (owner, 2026-11-13); only a new major
 * number, 0.x -> 1.0 included, is `major`.
 */
export function stepOf(
	current: string,
	latest: string,
): 'none' | 'patch' | 'minor' | 'major' {
	const [a, b, c] = parts(current);
	const [x, y, z] = parts(latest);
	if (x < a || (x === a && (y < b || (y === b && z <= c)))) return 'none';
	if (x > a) return 'major';
	if (y > b) return 'minor';
	return 'patch';
}

export interface Classified {
	readonly class: Class;
	readonly admitted: boolean;
	readonly current: string;
}

/**
 * Classify one npm dependency. `locked` is the version `bun.lock` resolved;
 * `satisfies` is `Bun.semver.satisfies`, injected so this stays pure.
 * Returns undefined when nothing is behind.
 */
export function classify(
	range: string,
	latest: string,
	locked: string | undefined,
	satisfies: (version: string, range: string) => boolean,
): Classified | undefined {
	const floor = floorOf(range);
	if (!floor) return undefined;
	const admitted = satisfies(latest, range);
	const current = locked && satisfies(locked, range) ? locked : floor;
	const step = stepOf(current, latest);
	if (step === 'none') return undefined;
	if (!admitted && hasUpperBound(range))
		return { class: 'ceiling', admitted, current };
	return { class: step, admitted, current };
}

export interface Counts {
	patch: number;
	minor: number;
	major: number;
	ceiling: number;
	manual: number;
}

export function countBy(items: readonly Item[]): Counts {
	const counts: Counts = {
		patch: 0,
		minor: 0,
		major: 0,
		ceiling: 0,
		manual: 0,
	};
	for (const item of items) counts[item.class] += 1;
	return counts;
}

/** What the bump-dependencies agent applies without asking. */
export function isBumpable(item: Item): boolean {
	if (item.class === 'ceiling' || item.class === 'manual') return false;
	return item.class === 'patch' || item.class === 'minor' || item.inHouse;
}

/** Pins of Bun found in a text file: a workflow or action, a Dockerfile, a package.json. */
export function bunPinsIn(text: string): string[] {
	const found: string[] = [];
	const patterns: RegExp[] = [
		/\bbun-version:\s*['"]?(\d+\.\d+\.\d+)['"]?/g,
		/\boven\/bun:(\d+\.\d+\.\d+)/g,
		/"packageManager"\s*:\s*"bun@(\d+\.\d+\.\d+)"/g,
	];
	for (const pattern of patterns)
		for (const match of text.matchAll(pattern))
			if (match[1]) found.push(match[1]);
	return found;
}

/** `uses: owner/repo@vN` lines of a workflow or composite action, without local `./` ones. */
export function actionUsesIn(text: string): string[] {
	const found: string[] = [];
	for (const match of text.matchAll(
		/^\s*-?\s*uses:\s*([\w.-]+\/[\w./-]+@[\w.-]+)/gm,
	))
		if (match[1]) found.push(match[1]);
	return found;
}

/** `image: name:tag` of compose files and `FROM name:tag` of Dockerfiles, minus `oven/bun` (a Bun pin). */
export function dockerImagesIn(text: string): string[] {
	const found: string[] = [];
	const patterns = [
		/^\s*image:\s*['"]?([^\s'"#]+)/gm,
		/^\s*FROM\s+(?:--\S+\s+)?([^\s]+)/gim,
	];
	for (const pattern of patterns)
		for (const match of text.matchAll(pattern)) {
			const image = match[1];
			if (!image || image.startsWith('oven/bun') || image.includes('$'))
				continue;
			if (image === 'scratch' || !/[:@]/.test(image)) continue;
			found.push(image);
		}
	return found;
}

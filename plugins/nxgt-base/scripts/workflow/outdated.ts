#!/usr/bin/env bun
/**
 * What is behind its latest version in the current repository, read-only:
 * npm dependencies (workspaces too) against the registry's `latest`, every
 * Bun pin against the latest Bun, and the GitHub Action and Docker image
 * tags listed for a manual look. Exists so a session sees the backlog at
 * SessionStart instead of remembering it; the `bump-dependencies` agent acts
 * on this output. Results are cached 24 h under
 * `~/.cache/nxgt-outdated/<repo>.json` (dropped when a manifest changes).
 *
 *   bun scripts/workflow/outdated.ts [--json] [--quiet] [--refresh] [--timeout <ms>]
 *
 * Exit code is 0, except 2 for wrong arguments or no package.json (0 with
 * `--quiet`): a registry that does not answer is reported as `unchecked`,
 * never as "current".
 */

import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, join, relative } from 'node:path';
import { $, Glob } from 'bun';
import {
	actionUsesIn,
	bunPinsIn,
	type Class,
	type Counts,
	classify,
	countBy,
	dockerImagesIn,
	floorOf,
	type Item,
	isInHouse,
	isRegistryRange,
	stepOf,
} from './lib/outdated';

const SECTIONS = [
	'dependencies',
	'devDependencies',
	'peerDependencies',
	'optionalDependencies',
] as const;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const IGNORED = [
	'node_modules/',
	'.git/',
	'dist/',
	'build/',
	'.next/',
	'coverage/',
];

export interface Report {
	readonly repo: string;
	readonly checkedAt: string;
	readonly items: readonly Item[];
	/** Names the registry did not answer for (network, timeout); never counted as current. */
	readonly unchecked: readonly string[];
	/** Names the npm registry does not serve (a private package). */
	readonly unregistered: readonly string[];
	readonly counts: Counts;
}

export async function repoRoot(cwd: string): Promise<string | undefined> {
	const result = await $`git rev-parse --show-toplevel`
		.cwd(cwd)
		.quiet()
		.nothrow();
	if (result.exitCode === 0) return result.text().trim();
	return (await Bun.file(join(cwd, 'package.json')).exists()) ? cwd : undefined;
}

/** The repository's name, the same from the main checkout and from any of its worktrees. */
async function repoName(root: string): Promise<string> {
	const common = await $`git rev-parse --path-format=absolute --git-common-dir`
		.cwd(root)
		.quiet()
		.nothrow();
	if (common.exitCode === 0) return basename(dirname(common.text().trim()));
	return basename(root);
}

const fileLists = new Map<string, string[]>();

/** Tracked and untracked-but-not-ignored files (so `node_modules` is never walked); a glob walk without git. */
async function listFiles(root: string): Promise<string[]> {
	const known = fileLists.get(root);
	if (known) return known;
	const result = await $`git ls-files -co --exclude-standard`
		.cwd(root)
		.quiet()
		.nothrow();
	let files: string[];
	if (result.exitCode === 0) files = result.text().split('\n').filter(Boolean);
	else {
		files = [];
		for await (const file of new Glob('**/*').scan({ cwd: root, dot: true }))
			files.push(file);
	}
	files = files.filter(
		(file) => !IGNORED.some((part) => `/${file}`.includes(`/${part}`)),
	);
	fileLists.set(root, files);
	return files;
}

async function scan(root: string, pattern: string): Promise<string[]> {
	const glob = new Glob(pattern);
	return (await listFiles(root)).filter((file) => glob.match(file)).sort();
}

async function lockedVersions(root: string): Promise<Map<string, string>> {
	const locked = new Map<string, string>();
	const file = Bun.file(join(root, 'bun.lock'));
	if (!(await file.exists())) return locked;
	try {
		const lock = Bun.JSONC.parse(await file.text()) as {
			packages?: Record<string, [string, ...unknown[]]>;
		};
		for (const [key, entry] of Object.entries(lock.packages ?? {})) {
			const id = entry[0];
			if (key.includes('/') && !key.startsWith('@')) continue;
			if (key.startsWith('@') && key.split('/').length > 2) continue;
			const at = id.lastIndexOf('@');
			if (at > 0) locked.set(id.slice(0, at), id.slice(at + 1));
		}
	} catch {
		// an unreadable lock only means the range floor is used
	}
	return locked;
}

async function fetchLatest(
	name: string,
	timeoutMs: number,
): Promise<{ version?: string; status: 'ok' | 'missing' | 'error' }> {
	try {
		const response = await fetch(`https://registry.npmjs.org/${name}/latest`, {
			signal: AbortSignal.timeout(timeoutMs),
			headers: { accept: 'application/json' },
		});
		if (response.status === 404) return { status: 'missing' };
		if (!response.ok) return { status: 'error' };
		const body = (await response.json()) as { version?: string };
		return body.version
			? { version: body.version, status: 'ok' }
			: { status: 'error' };
	} catch {
		return { status: 'error' };
	}
}

async function pool<T, R>(
	values: readonly T[],
	size: number,
	run: (value: T) => Promise<R>,
): Promise<R[]> {
	const results: R[] = new Array(values.length);
	let next = 0;
	const worker = async (): Promise<void> => {
		while (next < values.length) {
			const index = next++;
			results[index] = await run(values[index] as T);
		}
	};
	await Promise.all(
		Array.from({ length: Math.min(size, values.length) }, worker),
	);
	return results;
}

interface Declared {
	readonly name: string;
	readonly range: string;
	readonly section: string;
	readonly files: string[];
}

export async function check(
	root: string,
	options: { timeoutMs: number },
): Promise<Report> {
	const repo = await repoName(root);
	const locked = await lockedVersions(root);
	const declared = new Map<string, Declared>();
	const bunPins = new Map<string, { files: string[]; section: string }>();
	const actions = new Map<string, string[]>();
	const images = new Map<string, string[]>();

	for (const file of await scan(root, '**/package.json')) {
		const manifest = JSON.parse(
			await readFile(join(root, file), 'utf8'),
		) as Record<string, unknown>;
		for (const section of SECTIONS) {
			const table = manifest[section] as Record<string, string> | undefined;
			for (const [name, range] of Object.entries(table ?? {})) {
				if (!isRegistryRange(range)) continue;
				const key = `${name}\0${range}\0${section}`;
				const entry = declared.get(key) ?? { name, range, section, files: [] };
				entry.files.push(file);
				declared.set(key, entry);
			}
		}
		const manager = manifest['packageManager'];
		if (typeof manager === 'string' && manager.startsWith('bun@')) {
			const version = manager.slice(4);
			const pin = bunPins.get(version) ?? {
				files: [],
				section: 'packageManager',
			};
			pin.files.push(file);
			bunPins.set(version, pin);
		}
	}

	const textFiles = [
		...(await scan(root, '.github/workflows/*.{yml,yaml}')),
		...(await scan(root, '.github/actions/**/action.{yml,yaml}')),
		...(await scan(root, '**/Dockerfile*')),
		...(await scan(root, '**/{docker-compose,compose}*.{yml,yaml}')),
	];
	for (const file of new Set(textFiles)) {
		const text = await readFile(join(root, file), 'utf8');
		for (const version of bunPinsIn(text)) {
			const pin = bunPins.get(version) ?? {
				files: [],
				section: 'bun-version / oven/bun',
			};
			pin.files.push(file);
			bunPins.set(version, pin);
		}
		for (const use of actionUsesIn(text))
			actions.set(use, [...(actions.get(use) ?? []), file]);
		for (const image of dockerImagesIn(text))
			images.set(image, [...(images.get(image) ?? []), file]);
	}

	const names = [
		...new Set([...[...declared.values()].map((d) => d.name), 'bun']),
	];
	const latest = new Map<string, string>();
	const unchecked = new Set<string>();
	const unregistered = new Set<string>();
	await pool(names, 16, async (name) => {
		const answer = await fetchLatest(name, options.timeoutMs);
		if (answer.status === 'ok' && answer.version)
			latest.set(name, answer.version);
		else if (answer.status === 'missing') unregistered.add(name);
		else unchecked.add(name);
	});

	const items: Item[] = [];
	for (const entry of declared.values()) {
		const newest = latest.get(entry.name);
		if (!newest) continue;
		// A peer range is a promise to consumers, not an install: the lock says nothing
		// about it, and a range that already admits the latest stays as wide as it is.
		const peer = entry.section === 'peerDependencies';
		const result = classify(
			entry.range,
			newest,
			peer ? undefined : locked.get(entry.name),
			Bun.semver.satisfies,
		);
		if (!result || (peer && result.admitted)) continue;
		items.push({
			kind: 'npm',
			name: entry.name,
			section: entry.section,
			files: [...new Set(entry.files)],
			range: entry.range,
			current: result.current,
			latest: newest,
			class: result.class,
			admitted: result.admitted,
			inHouse: isInHouse(entry.name),
		});
	}

	const bunLatest = latest.get('bun');
	if (bunLatest)
		for (const [version, pin] of bunPins) {
			const step = stepOf(version, bunLatest);
			if (step === 'none') continue;
			items.push({
				kind: 'bun',
				name: 'bun',
				section: pin.section,
				files: [...new Set(pin.files)],
				range: version,
				current: floorOf(version) ?? version,
				latest: bunLatest,
				class: step,
				inHouse: false,
			});
		}

	for (const [use, files] of actions) {
		const at = use.lastIndexOf('@');
		items.push({
			kind: 'action',
			name: use.slice(0, at),
			section: 'uses',
			files: [...new Set(files)],
			range: use.slice(at + 1),
			current: use.slice(at + 1),
			class: 'manual',
			inHouse: false,
		});
	}
	for (const [image, files] of images) {
		const at = image.lastIndexOf(':');
		items.push({
			kind: 'docker',
			name: at > 0 ? image.slice(0, at) : image,
			section: 'image',
			files: [...new Set(files)],
			range: at > 0 ? image.slice(at + 1) : image,
			current: at > 0 ? image.slice(at + 1) : image,
			class: 'manual',
			inHouse: false,
		});
	}

	const order: Record<Class, number> = {
		major: 0,
		minor: 1,
		patch: 2,
		ceiling: 3,
		manual: 4,
	};
	items.sort(
		(a, b) => order[a.class] - order[b.class] || a.name.localeCompare(b.name),
	);
	return {
		repo,
		checkedAt: new Date().toISOString(),
		items,
		unchecked: [...unchecked].sort(),
		unregistered: [...unregistered].sort(),
		counts: countBy(items),
	};
}

async function fingerprint(root: string): Promise<string> {
	const hash = createHash('sha1');
	const files = [
		...(await scan(root, '**/package.json')),
		...(await scan(root, '.github/**/*.{yml,yaml}')),
		...(await scan(root, '**/Dockerfile*')),
		...(await scan(root, '**/{docker-compose,compose}*.{yml,yaml}')),
		...((await Bun.file(join(root, 'bun.lock')).exists()) ? ['bun.lock'] : []),
	];
	for (const file of new Set(files))
		hash.update(file).update(await readFile(join(root, file)));
	return hash.digest('hex');
}

export async function cachedCheck(
	root: string,
	options: {
		timeoutMs: number;
		refresh: boolean;
		home?: string;
		/** On a miss return undefined instead of asking the registry. */
		cacheOnly?: boolean;
	},
): Promise<Report | undefined> {
	const repo = await repoName(root);
	const cacheFile = join(
		options.home ?? homedir(),
		'.cache',
		'nxgt-outdated',
		`${repo}.json`,
	);
	const print = await fingerprint(root);
	if (!options.refresh) {
		try {
			const cached = JSON.parse(await readFile(cacheFile, 'utf8')) as {
				fingerprint: string;
				report: Report;
			};
			if (
				cached.fingerprint === print &&
				Date.now() - Date.parse(cached.report.checkedAt) < CACHE_TTL_MS
			)
				return cached.report;
		} catch {
			// no cache yet
		}
	}
	if (options.cacheOnly) return undefined;
	const report = await check(root, options);
	if (report.unchecked.length === 0) {
		try {
			await mkdir(dirname(cacheFile), { recursive: true });
			const temp = `${cacheFile}.${process.pid}.tmp`;
			await writeFile(temp, JSON.stringify({ fingerprint: print, report }));
			await rename(temp, cacheFile);
		} catch {
			// a cache that cannot be written only costs the next run a lookup
		}
	}
	return report;
}

export function render(report: Report, root: string): string {
	const lines: string[] = [];
	const c = report.counts;
	lines.push(
		`${report.repo}: ${c.major} major, ${c.minor} minor, ${c.patch} patch, ${c.ceiling} ceiling (skipped), ${c.manual} to check by hand`,
	);
	for (const item of report.items) {
		const arrow = item.latest
			? `${item.current} -> ${item.latest}`
			: item.current;
		const tags = [
			item.inHouse ? 'in-house' : '',
			item.admitted ? 'range admits it' : '',
		]
			.filter(Boolean)
			.join(', ');
		const where = item.files
			.map((f) => relative(root, join(root, f)))
			.slice(0, 2)
			.join(', ');
		lines.push(
			`  ${item.class.padEnd(7)} ${item.kind.padEnd(6)} ${item.name}  ${arrow}  [${item.section}${tags ? `; ${tags}` : ''}]  ${where}${item.files.length > 2 ? ` +${item.files.length - 2}` : ''}`,
		);
	}
	if (report.unchecked.length)
		lines.push(
			`unchecked (registry did not answer): ${report.unchecked.join(', ')}`,
		);
	if (report.unregistered.length)
		lines.push(`not on npmjs (skipped): ${report.unregistered.join(', ')}`);
	return lines.join('\n');
}

/** Behind means anything a session can act on; `manual` alone is a list to glance at, not a backlog. */
export function isBehind(report: Report): boolean {
	const c = report.counts;
	return c.major + c.minor + c.patch + c.ceiling > 0;
}

if (import.meta.main) {
	const args = process.argv.slice(2);
	const flag = (name: string): boolean => args.includes(name);
	const known = ['--json', '--quiet', '--refresh', '--timeout'];
	const timeoutAt = args.indexOf('--timeout');
	const timeoutMs = timeoutAt >= 0 ? Number(args[timeoutAt + 1]) : 4000;
	const bad = args.filter(
		(a, i) => a.startsWith('--') && !known.includes(a) && i !== timeoutAt + 1,
	);
	if (bad.length || !Number.isFinite(timeoutMs)) {
		console.error(
			`usage: outdated.ts [--json] [--quiet] [--refresh] [--timeout <ms>]`,
		);
		process.exit(2);
	}
	const root = await repoRoot(process.cwd());
	if (!root || !(await Bun.file(join(root, 'package.json')).exists())) {
		if (!flag('--quiet')) console.error('no package.json here');
		process.exit(flag('--quiet') ? 0 : 2);
	}
	const report = (await cachedCheck(root, {
		timeoutMs,
		refresh: flag('--refresh'),
	})) as Report;
	if (flag('--quiet') && !isBehind(report) && report.unchecked.length === 0)
		process.exit(0);
	console.log(
		flag('--json') ? JSON.stringify(report, null, 2) : render(report, root),
	);
}

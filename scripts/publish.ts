#!/usr/bin/env bun
/**
 * Publishes every package whose current version is not on the registry yet,
 * in dependency order, with `bun publish`.
 *
 * This exists instead of `changeset publish` because Changesets shells out to
 * `npm publish`, and Bun is the package manager for this repository: the
 * lockfile is `bun.lock`, `bun pm pack` is what rewrites `workspace:*` into a
 * real version, and `verify:artifacts` reproduces a Bun install specifically.
 * Publishing with a different package manager than the one everything else is
 * verified against is how you ship an artifact nobody tested.
 *
 * `changeset version` still does the versioning and the changelogs — it is
 * pure bookkeeping and touches no registry. Only the publish step is ours.
 *
 * Output format: every published package prints `New tag: <name>@<version>`
 * (what `changesets/action@v1` parsed) and, when `$CHANGESETS_OUTPUT` is set,
 * appends one NDJSON `git-tag` event for `@v2`. Do not drop either without
 * checking the action version in `.github/workflows/release.yml`. The action
 * then pushes that tag, so it has to *exist*. `changeset publish` creates it;
 * announcing one without creating it fails the release after every package is
 * already on the registry, which is the worst place to fail.
 *
 * Every package goes to two registries (owner, 2026-11-14, tracking
 * SteveGT96/nxgt-docker#58): npm.softistx.com first, the primary, with
 * `$NPM_REGISTRY_PUBLISH_TOKEN`, then GitHub Packages with `$GITHUB_TOKEN`,
 * for 30 days after the switch. Each is published from a staged copy of the
 * packed tarball (`publishStaged`), whose manifest and bunfig both name the
 * registry, and each skips a version it already has. Nothing is written to
 * `~/.npmrc`. `--dry-run` reads both registries and stops at
 * `bun publish --dry-run`: nothing is published nor tagged.
 *
 * `--registry npm` is the other target: it publishes only the packages that
 * opt in with `"nxgt": { "npm": true }`, to the public npm registry, with
 * `$NPM_TOKEN`, and creates no tag (the tag is what started it). It runs in
 * CI only, from `.github/workflows/publish.yml`; `scripts/publish-npm.ts`
 * says how and why those packages go to both registries.
 */

import { appendFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { $ } from 'bun';
import {
	GITHUB_TARGET,
	optsInToNpm,
	publishAllToNpm,
	publishStaged,
	SOFTISTX_TARGET,
	type StageTarget,
	type Target,
	targetOf,
} from './publish-npm';

/** One NDJSON event `changesets/action@v2` reads from `$CHANGESETS_OUTPUT`. */
export function changesetsGitTagEvent(
	packageName: string,
	tag: string,
): string {
	return `${JSON.stringify({ type: 'git-tag', tag, packageName })}\n`;
}

export async function appendChangesetsOutput(
	outputPath: string,
	packageName: string,
	tag: string,
): Promise<void> {
	await appendFile(outputPath, changesetsGitTagEvent(packageName, tag));
}

/**
 * Creates the release tag `<name>@<version>` at `HEAD`, annotated, the way
 * `changeset publish` would. Annotated because a lightweight tag is invisible
 * to `git push --follow-tags` (and skipped by `changeset tag`), so it never
 * reaches GitHub and `publish.yml` never fires. `--force` because a re-run
 * after a partial failure must not stop on a tag it already made.
 */
export function createReleaseTag(
	tag: string,
	cwd: string,
): Promise<{ exitCode: number; stderr: Buffer }> {
	return $`git tag -a -f -m ${tag} ${tag}`.cwd(cwd).quiet().nothrow();
}

const ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '');

type Pkg = {
	name: string;
	version: string;
	dir: string;
	deps: Set<string>;
	npm: boolean;
};

/** The packages a target publishes: every one to GitHub Packages, the opted-in ones to npm. */
export function forTarget<P extends { npm: boolean }>(
	pkgs: readonly P[],
	target: Target,
): P[] {
	return target === 'npm' ? pkgs.filter((p) => p.npm) : [...pkgs];
}

async function readPackages(): Promise<Pkg[]> {
	const pkgs: Pkg[] = [];
	for (const rel of [
		...new Bun.Glob('packages/*/package.json').scanSync(ROOT),
	].sort()) {
		const m = await Bun.file(join(ROOT, rel)).json();
		if (m.private) continue;
		const deps = new Set<string>();
		for (const field of ['dependencies', 'peerDependencies']) {
			for (const dep of Object.keys(m[field] ?? {})) {
				if (dep.startsWith('@softistx/')) deps.add(dep);
			}
		}
		pkgs.push({
			name: m.name,
			version: m.version,
			dir: join(ROOT, rel.replace(/\/package\.json$/, '')),
			deps,
			npm: optsInToNpm(m),
		});
	}
	return pkgs;
}

/** Dependencies first, so a consumer is never on the registry before its dependency. */
function inDependencyOrder(pkgs: Pkg[]): Pkg[] {
	const byName = new Map(pkgs.map((p) => [p.name, p]));
	const done = new Set<string>();
	const order: Pkg[] = [];
	while (order.length < pkgs.length) {
		const ready = pkgs.filter(
			(p) =>
				!done.has(p.name) &&
				[...p.deps].every((d) => !byName.has(d) || done.has(d)),
		);
		if (ready.length === 0) {
			const stuck = pkgs.filter((p) => !done.has(p.name)).map((p) => p.name);
			throw new Error(`dependency cycle between: ${stuck.join(', ')}`);
		}
		for (const p of ready) {
			order.push(p);
			done.add(p.name);
		}
	}
	return order;
}

/**
 * Already on `target` at this exact version? Then there is nothing to do.
 * Both registries have no per-version document that answers without a token,
 * so this reads the package's document and looks the version up. Only a 404
 * means "never published"; a 401 or 403 is a token problem and throws rather
 * than letting `bun publish` try a version that may exist.
 */
export async function isOn(
	target: StageTarget,
	name: string,
	version: string,
	fetcher: typeof fetch = fetch,
): Promise<boolean> {
	const token = process.env[target.tokenEnv];
	if (!token) {
		throw new Error(
			`${target.tokenEnv} is unset: it authenticates the reads and publishes on ${target.registry}`,
		);
	}
	const res = await fetcher(`${target.registry}/${name.replace('/', '%2F')}`, {
		headers: { authorization: `Bearer ${token}` },
	});
	if (res.status === 404) return false;
	if (!res.ok) {
		throw new Error(
			`${name}: ${target.registry} answered ${res.status} (a 401 or 403 means the token ${target.tokenEnv} lacks access)`,
		);
	}
	const doc = (await res.json().catch(() => null)) as {
		versions?: Record<string, unknown>;
	} | null;
	return doc?.versions?.[version] !== undefined;
}

/** On the primary registry, npm.softistx.com. */
export function isPublished(
	name: string,
	version: string,
	fetcher: typeof fetch = fetch,
): Promise<boolean> {
	return isOn(SOFTISTX_TARGET, name, version, fetcher);
}

/** The registries every package goes to, the primary first. */
export const DUAL_TARGETS: readonly StageTarget[] = [
	SOFTISTX_TARGET,
	GITHUB_TARGET,
];

export type Outcome = 'published' | 'skipped' | 'failed';

/**
 * What a package's per-registry outcomes add up to. Any failure fails it (and
 * it is never tagged: a rerun skips what went out and tags once the rest
 * has); otherwise one publish makes it published, and nothing else skipped.
 */
export function verdictOf(outcomes: readonly Outcome[]): Outcome {
	if (outcomes.includes('failed')) return 'failed';
	return outcomes.includes('published') ? 'published' : 'skipped';
}

/** One package to one registry: skip a version it has, else publish the staged copy. */
async function publishTo(
	pkg: Pkg,
	target: StageTarget,
	dryRun: boolean,
): Promise<Outcome> {
	const id = `${pkg.name}@${pkg.version}`;
	if (await isOn(target, pkg.name, pkg.version)) {
		console.log(`  skip      ${id} (already on ${target.registry})`);
		return 'skipped';
	}
	const workdir = await mkdtemp(join(tmpdir(), 'nxgt-core-pub-'));
	try {
		const result = await publishStaged(pkg.dir, workdir, target, { dryRun });
		if (result.exitCode === 0) {
			console.log(
				`  ${dryRun ? 'dry-run  ' : 'published'} ${id} to ${target.registry}`,
			);
			return 'published';
		}
		console.error(`  FAILED    ${id} (${target.registry})`);
		console.error(
			`${result.stdout.toString()}${result.stderr.toString()}`
				.trim()
				.split('\n')
				.map((l) => `            ${l}`)
				.join('\n'),
		);
		return 'failed';
	} finally {
		await rm(workdir, { recursive: true, force: true });
	}
}

async function main(): Promise<void> {
	const argv = process.argv.slice(2);
	const target = targetOf(argv);
	const dryRun = argv.includes('--dry-run');
	if (dryRun && target === 'npm') {
		throw new Error('--dry-run is not supported with --registry npm');
	}
	const packages = forTarget(inDependencyOrder(await readPackages()), target);
	if (target === 'npm') {
		return publishAllToNpm(packages, { onPrimary: isPublished });
	}
	let published = 0;
	let failed = 0;
	let skipped = 0;
	const changesetsOutput = process.env['CHANGESETS_OUTPUT'];

	for (const pkg of packages) {
		// The primary first: when it fails, GitHub Packages is not tried.
		const [primary, ...others] = DUAL_TARGETS as [
			StageTarget,
			...StageTarget[],
		];
		const outcomes = [await publishTo(pkg, primary, dryRun)];
		if (outcomes[0] !== 'failed') {
			for (const other of others) {
				outcomes.push(await publishTo(pkg, other, dryRun));
			}
		}
		const verdict = verdictOf(outcomes);
		if (verdict === 'failed') {
			failed++;
			continue;
		}
		if (verdict === 'skipped') {
			skipped++;
			continue;
		}
		published++;
		if (dryRun) continue;

		const tag = `${pkg.name}@${pkg.version}`;
		const tagged = await createReleaseTag(tag, ROOT);
		if (tagged.exitCode !== 0) {
			console.error(`  warning   could not tag ${tag}`);
			console.error(`            ${tagged.stderr.toString().trim()}`);
		}

		// v1 parsed this stdout line; keep it so a leftover runner still
		// creates GitHub releases. v2 reads `$CHANGESETS_OUTPUT` instead.
		console.log(`New tag: ${tag}`);
		if (changesetsOutput) {
			await appendChangesetsOutput(changesetsOutput, pkg.name, tag);
		}
	}

	console.log(
		`\n${published} ${dryRun ? 'would publish' : 'published'}, ${failed} failed, ` +
			`${skipped} already up to date.`,
	);

	if (failed > 0) {
		console.error(
			'\nA publish failed. If it says two-factor authentication is required, the\n' +
				'$GITHUB_TOKEN must carry `packages: write` (the job token in CI) and\n' +
				'$NPM_REGISTRY_PUBLISH_TOKEN must be the npm.softistx.com publish token.\n' +
				'See AGENTS.md.',
		);
		process.exit(1);
	}
}

if (import.meta.main) {
	await main();
}

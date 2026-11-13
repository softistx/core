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
 * Credentials come from `bunfig.toml`, which reads `$GITHUB_TOKEN` from the
 * environment (GitHub Packages). Nothing is written to `~/.npmrc`.
 *
 * `--registry npm` is the other target: it publishes only the packages that
 * opt in with `"nxgt": { "npm": true }`, to the public npm registry, with
 * `$NPM_TOKEN`, and creates no tag (the tag is what started it). It runs in
 * CI only, from `.github/workflows/publish.yml`; `scripts/publish-npm.ts`
 * says how and why those packages go to both registries.
 */

import { appendFile } from 'node:fs/promises';
import { join } from 'node:path';
import { $ } from 'bun';
import {
	optsInToNpm,
	publishAllToNpm,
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
const REGISTRY = 'https://npm.pkg.github.com';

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
 * Already on the registry at this exact version? Then there is nothing to do.
 * GitHub Packages has no per-version document, so this reads the package's
 * document and looks the version up. Only a 404 means "never published"; a
 * 401 or 403 is a token problem and throws rather than letting `bun publish`
 * try a version that may exist.
 */
export async function isPublished(
	name: string,
	version: string,
	fetcher: typeof fetch = fetch,
): Promise<boolean> {
	const token = process.env['GITHUB_TOKEN'];
	if (!token) {
		throw new Error(
			'GITHUB_TOKEN is unset: it authenticates the GitHub Packages reads and publishes',
		);
	}
	const res = await fetcher(`${REGISTRY}/${name.replace('/', '%2F')}`, {
		headers: { authorization: `Bearer ${token}` },
	});
	if (res.status === 404) return false;
	if (!res.ok) {
		throw new Error(
			`${name}: GitHub Packages answered ${res.status} (a 401 or 403 means the token lacks packages access)`,
		);
	}
	const doc = (await res.json().catch(() => null)) as {
		versions?: Record<string, unknown>;
	} | null;
	return doc?.versions?.[version] !== undefined;
}

async function main(): Promise<void> {
	const target = targetOf(process.argv.slice(2));
	const packages = forTarget(inDependencyOrder(await readPackages()), target);
	if (target === 'npm') {
		return publishAllToNpm(packages, { onGithub: isPublished });
	}
	let published = 0;
	let failed = 0;
	const changesetsOutput = process.env['CHANGESETS_OUTPUT'];

	for (const pkg of packages) {
		if (await isPublished(pkg.name, pkg.version)) {
			console.log(`  skip      ${pkg.name}@${pkg.version} (already published)`);
			continue;
		}

		const result = await $`bun publish`.cwd(pkg.dir).quiet().nothrow();
		const output = `${result.stdout.toString()}${result.stderr.toString()}`;

		if (result.exitCode === 0) {
			published++;
			console.log(`  published ${pkg.name}@${pkg.version}`);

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
		} else {
			failed++;
			console.error(`  FAILED    ${pkg.name}@${pkg.version}`);
			console.error(
				output
					.trim()
					.split('\n')
					.map((l) => `            ${l}`)
					.join('\n'),
			);
		}
	}

	console.log(
		`\n${published} published, ${failed} failed, ` +
			`${packages.length - published - failed} already up to date.`,
	);

	if (failed > 0) {
		console.error(
			'\nA publish failed. If it says two-factor authentication is required, the\n' +
				'$GITHUB_TOKEN must carry `packages: write` (the job token in CI).\n' +
				'See AGENTS.md.',
		);
		process.exit(1);
	}
}

if (import.meta.main) {
	await main();
}

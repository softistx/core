/**
 * The npm target of `scripts/publish.ts`: what it takes to publish a package
 * that opts in with `"nxgt": { "npm": true }` to the public npm registry as
 * well as to GitHub Packages.
 *
 * Both, not npm alone: every consumer's `bunfig.toml` maps the `@softistx`
 * scope to GitHub Packages, so a version that is only on npm is a 404 for
 * all of them until each one changes its registry. Publishing to both keeps
 * them working and lets the ones that cannot hold a GitHub token install from
 * npm.
 *
 * The source `package.json` keeps the GitHub Packages `publishConfig`
 * (`verify-artifacts` holds every package to it, and the GitHub target reads
 * it). The npm publish runs from a staged copy of the packed tarball whose
 * `publishConfig` is rewritten to npm and public, with a `bunfig.toml` that
 * maps the scope to npm and reads `$NPM_TOKEN`: the manifest, the scope and
 * the `--registry` flag all name npm, so no precedence rule between them can
 * send it to GitHub Packages.
 *
 * It runs in CI only, from `.github/workflows/publish.yml`, which holds the
 * organisation secret `NPM_TOKEN`. There is no npm token on a laptop.
 */

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { $ } from 'bun';

export const NPM_REGISTRY = 'https://registry.npmjs.org';

export type Target = 'github' | 'npm';

type NpmPkg = { name: string; version: string; dir: string };

/** `--registry npm` (or `--registry=npm`) selects the npm target; nothing selects GitHub Packages. */
export function targetOf(argv: readonly string[]): Target {
	const at = argv.findIndex(
		(arg) => arg === '--registry' || arg.startsWith('--registry='),
	);
	if (at === -1) return 'github';
	const value = argv[at]?.includes('=')
		? argv[at]?.slice('--registry='.length)
		: argv[at + 1];
	if (value === 'github' || value === 'npm') return value;
	throw new Error(
		`--registry must be "github" or "npm", not ${JSON.stringify(value)}`,
	);
}

/** Whether a manifest opts in to the npm target. Only `true` counts. */
export function optsInToNpm(manifest: Record<string, unknown>): boolean {
	const nxgt = manifest['nxgt'] as Record<string, unknown> | undefined;
	return nxgt?.['npm'] === true;
}

/** The packed manifest, sent to npm and public instead of GitHub Packages. */
export function npmManifest(
	manifest: Record<string, unknown>,
): Record<string, unknown> {
	return {
		...manifest,
		publishConfig: { registry: NPM_REGISTRY, access: 'public' },
	};
}

/** The `bunfig.toml` of the staged copy: the scope on npm, the token from the environment. */
export const NPM_BUNFIG = `[install.scopes]\n"@softistx" = { url = "${NPM_REGISTRY}/", token = "$NPM_TOKEN" }\n`;

/**
 * Already on npm at this exact version? npm serves one document per version
 * and needs no token to read a public one. Only a 404 means "never
 * published"; anything else that is not a 200 throws rather than letting
 * `bun publish` try a version that may exist.
 */
export async function isOnNpm(
	name: string,
	version: string,
	fetcher: typeof fetch = fetch,
): Promise<boolean> {
	const res = await fetcher(`${NPM_REGISTRY}/${name}/${version}`);
	if (res.status === 404) return false;
	if (res.ok) return true;
	throw new Error(`${name}@${version}: npm answered ${res.status}`);
}

/** Fails fast: without `$NPM_TOKEN` every npm publish would fail after the checks. */
export function requireNpmToken(env: Record<string, string | undefined>): void {
	if (!env['NPM_TOKEN']) {
		throw new Error(
			'NPM_TOKEN is unset: the npm target runs in CI only, from publish.yml, ' +
				'with the softistx organisation secret',
		);
	}
}

/**
 * Packs the package (`bun pm pack` resolves `workspace:` from `bun.lock`, as
 * the GitHub target's `bun publish` does), stages the tarball's contents in
 * `workdir` with the npm manifest and bunfig, and publishes that copy.
 * `dryRun` stops at `bun publish --dry-run`, which never authenticates: the
 * spec uses it on a fixture, and it proves nothing about a token.
 */
export async function publishToNpm(
	pkgDir: string,
	workdir: string,
	{ dryRun = false }: { dryRun?: boolean } = {},
): Promise<$.ShellOutput> {
	const packed = await $`bun pm pack --destination ${workdir} --quiet`
		.cwd(pkgDir)
		.quiet()
		.nothrow();
	if (packed.exitCode !== 0) return packed;
	const tarball = packed.stdout.toString().trim().split('\n').pop() ?? '';
	const extracted =
		await $`tar -xzf ${join(workdir, basename(tarball))} -C ${workdir}`
			.quiet()
			.nothrow();
	if (extracted.exitCode !== 0) return extracted;

	const staged = join(workdir, 'package');
	const manifestPath = join(staged, 'package.json');
	const manifest = await Bun.file(manifestPath).json();
	await Bun.write(
		manifestPath,
		`${JSON.stringify(npmManifest(manifest), null, '\t')}\n`,
	);
	await Bun.write(join(staged, 'bunfig.toml'), NPM_BUNFIG);
	const flags = dryRun ? ['--dry-run'] : [];
	return $`bun publish --registry ${NPM_REGISTRY} --access public ${flags}`
		.cwd(staged)
		.quiet()
		.nothrow();
}

/** The npm target: no tag, no changesets output, a scratch directory per package. */
async function publishOneToNpm(pkg: NpmPkg): Promise<boolean> {
	if (await isOnNpm(pkg.name, pkg.version)) {
		console.log(`  skip      ${pkg.name}@${pkg.version} (already on npm)`);
		return false;
	}
	const workdir = await mkdtemp(join(tmpdir(), 'nxgt-core-npm-'));
	try {
		const result = await publishToNpm(pkg.dir, workdir);
		if (result.exitCode !== 0) {
			throw new Error(
				`${result.stdout.toString()}${result.stderr.toString()}`.trim(),
			);
		}
		console.log(`  published ${pkg.name}@${pkg.version} to npm`);
		return true;
	} finally {
		await rm(workdir, { recursive: true, force: true });
	}
}

/** Publishes each package not on npm yet; exits 1 when one failed. */
export async function publishAllToNpm(
	packages: readonly NpmPkg[],
): Promise<void> {
	requireNpmToken(process.env);
	let published = 0;
	let failed = 0;
	for (const pkg of packages) {
		try {
			if (await publishOneToNpm(pkg)) published++;
		} catch (error) {
			failed++;
			console.error(`  FAILED    ${pkg.name}@${pkg.version} (npm)`);
			console.error(
				String(error instanceof Error ? error.message : error)
					.split('\n')
					.map((l) => `            ${l}`)
					.join('\n'),
			);
		}
	}
	console.log(
		`\n${published} published to npm, ${failed} failed, ` +
			`${packages.length - published - failed} already up to date.`,
	);
	if (failed > 0) process.exit(1);
}

import { npmDependencyProblems } from './npm';
import { onRegistry } from './registry';
import { type SiblingManifest, siblingRangeProblems } from './siblings';
import { type Tarball, tarballProblems } from './tarball';

/**
 * What a published manifest may not contain, measured on Bun 1.4.0 rather than
 * assumed:
 *
 *   - a `link:`, `file:` or `workspace:` in a field a consumer installs.
 *     `devDependencies` are exempt: a consumer never installs a dependency's
 *     dev dependencies, so a `link:` there is untidy, not harmful. A
 *     `workspace:` left in a tarball means `bun pm pack` did not resolve it,
 *     and no registry can.
 *   - a **required** peer that is on no registry. This is the shape that once
 *     broke every consumer's install with a 404 on `stx-sdk`. An *optional*
 *     peer is safe whatever its range; a required one is not.
 *   - an **exact pin on a sibling package**. `workspace:*` publishes as the
 *     exact version, so `@softistx/shared-hono@1.0.2` demanded
 *     `@softistx/shared-mongo@1.0.0` while the consumer's own `^1.0.0` resolved to
 *     1.1.0 — two copies in one tree, each registering the `Audit` Mongoose
 *     model, and `OverwriteModelError` on the second. `workspace:^` publishes
 *     as a caret range, which dedupes.
 *   - a **sibling range other than the one its `workspace:` spec produces**
 *     beside the sibling's version in this workspace; `siblings.ts` holds that
 *     check and why it is exact, not `satisfies`.
 *     This is what a stale `bun.lock` publishes: `workspace:^` is substituted from `bun.lock`, not from the sibling's
 *     `package.json`, so a `changeset version` that is not followed by a
 *     `bun install` publishes yesterday's numbers: `@softistx/shared-graphql@2.0.0`
 *     went out asking for `@softistx/security@^3.2.1` while its own `dist` imported
 *     the 4.0.0 API. The install succeeds, the types check, and the consumer
 *     quietly gets both majors. Nothing else here catches that, because every
 *     range involved is a well-formed caret.
 *   - a **package that lists itself** in a field a consumer installs. Neither
 *     of the checks above sees it: `@nxgt/material` shipped
 *     `"@nxgt/material": "."` for four months, and `.` is neither a `file:`
 *     prefix nor a digit. It is not inert — `.` resolves to the *consumer's*
 *     directory, so every install grew a second copy of the package reporting
 *     the consumer's own version, and a `bun.lock` entry no manifest declared.
 *     A package self-references through its `name` and `exports`; it never
 *     needs to depend on itself.
 *   - a **package whose `publishConfig` is not exactly
 *     `{ registry: "https://npm.pkg.github.com", access: "restricted" }`**.
 *     `scripts/publish.ts` runs `bun publish`, which never reads the
 *     changeset config's `access` nor `bunfig.toml`'s registry for the
 *     target: the packages are private on GitHub Packages.
 *   - a **license other than MIT, or no `LICENSE` in the tarball**. npm only
 *     ships the `LICENSE` in the package's own directory, never the root's.
 *   - a **`files` entry the tarball does not hold**. npm skips an entry that
 *     matches nothing, so a `docs` folder renamed or a mistyped entry would
 *     publish without a word.
 *   - **test code**: a `*.spec.*`, a `*.test.*`, a snapshot, or a
 *     `<subject>.fixtures.*` file.
 *   - a package that **publishes to npm** (`"nxgt": { "npm": true }`) and
 *     depends on or peers an `@softistx/*`, which is on GitHub Packages only;
 *     `npm.ts` holds that check.
 */
export async function manifestProblems(
	tarballs: readonly Tarball[],
	sources: readonly SiblingManifest[],
): Promise<string[]> {
	const manifests = tarballs.map((t) => t.manifest);
	const problems = [
		...tarballs.flatMap(tarballProblems),
		...manifestShapeProblems(manifests),
		...siblingRangeProblems(manifests, sources),
		...manifests.flatMap(accessProblems),
		...manifests.flatMap(npmDependencyProblems),
	];
	const own = new Set(manifests.map((m) => m['name'] as string));

	for (const manifest of manifests) {
		const meta =
			(manifest['peerDependenciesMeta'] as Record<
				string,
				{ optional?: boolean }
			>) ?? {};
		for (const peer of Object.keys(
			(manifest['peerDependencies'] as Record<string, string>) ?? {},
		)) {
			if (meta[peer]?.optional || own.has(peer)) continue;
			if (!(await onRegistry(peer))) {
				problems.push(
					`${manifest['name']}: peerDependencies.${peer} is required but is on no registry`,
				);
			}
		}
	}

	return problems;
}

/** A package whose `publishConfig` does not send it, restricted, to GitHub Packages. */
export function accessProblems(manifest: Record<string, unknown>): string[] {
	const name = manifest['name'] as string;
	const config = manifest['publishConfig'] as
		| Record<string, unknown>
		| undefined;
	return config?.['registry'] === 'https://npm.pkg.github.com' &&
		config['access'] === 'restricted'
		? []
		: [
				`${name}: publishConfig must be { registry: "https://npm.pkg.github.com", access: "restricted" }; ` +
					'these packages are private',
			];
}

/**
 * Every check on the manifests' dependency fields that needs no network nor
 * the workspace: a `link:`, `file:` or `workspace:`, a package listing
 * itself, and an exact pin on a sibling. Pure, so it has specs.
 */
export function manifestShapeProblems(
	manifests: readonly Record<string, unknown>[],
): string[] {
	const own = new Set(manifests.map((m) => m['name'] as string));
	return manifests.flatMap((manifest) =>
		['dependencies', 'peerDependencies', 'optionalDependencies'].flatMap(
			(field) =>
				Object.entries<string>(
					(manifest[field] as Record<string, string>) ?? {},
				).flatMap(([dep, range]) =>
					dependencyProblems(
						manifest['name'] as string,
						field,
						dep,
						String(range),
						own,
					),
				),
		),
	);
}

function dependencyProblems(
	name: string,
	field: string,
	dep: string,
	range: string,
	own: ReadonlySet<string>,
): string[] {
	const problems: string[] = [];
	if (/^(link|file):/.test(range)) {
		problems.push(`${name}: ${field}.${dep} = ${range}`);
	}
	if (range.startsWith('workspace:')) {
		problems.push(
			`${name}: ${field}.${dep} = ${range}, which \`bun pm pack\` should ` +
				'have resolved',
		);
	}
	if (dep === name) {
		problems.push(
			`${name}: ${field} lists itself as ${range}; a relative path ` +
				"there resolves to the CONSUMER's directory — " +
				'`exports` already makes the package self-referencing',
		);
	}
	if (own.has(dep) && /^\d/.test(range)) {
		problems.push(
			`${name}: ${field}.${dep} = ${range} pins a sibling exactly; ` +
				'use `workspace:^` so the consumer gets one copy',
		);
	}
	return problems;
}

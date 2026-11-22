import { join } from 'node:path';
import { $ } from 'bun';
import { type Pkg, ROOT } from './packages';
import { onRegistry } from './registry';
import { readTarball, type Tarball } from './tarball';

export type Packed = {
	tarballs: Tarball[];
	/** Each package's name to `file:<its tarball>`. */
	overrides: Record<string, string>;
};

/** Packs every package into `workdir`, the way `npm publish` would. */
export async function pack(
	workdir: string,
	packages: readonly Pkg[],
): Promise<Packed> {
	console.log(`Packing ${packages.length} packages…`);
	const files: string[] = [];
	const overrides: Record<string, string> = {};
	for (const pkg of packages) {
		await $`bun pm pack --destination ${workdir}`.cwd(pkg.dir).quiet();
		const file = [...new Bun.Glob('*.tgz').scanSync(workdir)]
			.map((f) => join(workdir, f))
			.find((f) => !files.includes(f));
		if (!file) throw new Error(`${pkg.name}: bun pm pack produced no tarball`);
		files.push(file);
		overrides[pkg.name] = `file:${file}`;
	}
	return { tarballs: await Promise.all(files.map(readTarball)), overrides };
}

/**
 * An optional peer is installed only by whoever asks for it, so ask for each
 * one: a subpath that needs it then loads because it is installed on purpose,
 * not because another package's peer happened to hoist it. One on no registry
 * is left out, as the manifest check allows.
 */
async function optionalPeersOf({
	tarballs,
	overrides,
}: Packed): Promise<Record<string, string>> {
	const peers: Record<string, string> = {};
	for (const { manifest } of tarballs) {
		const meta =
			(manifest['peerDependenciesMeta'] as Record<
				string,
				{ optional?: boolean }
			>) ?? {};
		for (const [peer, range] of Object.entries<string>(
			(manifest['peerDependencies'] as Record<string, string>) ?? {},
		)) {
			if (!meta[peer]?.optional || peer in overrides || peer in peers) {
				continue;
			}
			if (await onRegistry(peer)) peers[peer] = range;
		}
	}
	return peers;
}

/**
 * The `typescript` the probe installs: the workspace's own, its root
 * `devDependencies` range. Left to Bun, the probe would take the newest
 * version the packages' `^6.0.3 || ^7.0.0` peer allows, so the fixture emit
 * (`emit.ts`) would run TypeScript 7 in every job and 6 in none. With the
 * root's range it runs 6 (`~6.0.3`) in CI's main job, and 7 in "Newest
 * peers", whose `newest-peers.ts` rewrites that range to `^7.0.0`. Empty
 * when the root names no `typescript`.
 */
export function workspaceTypeScript(
	root: Record<string, unknown>,
): Record<string, string> {
	const range = (
		root['devDependencies'] as Record<string, string> | undefined
	)?.['typescript'];
	return range === undefined ? {} : { typescript: range };
}

/**
 * The consumer workdir sits outside the repository, so it does not see the
 * repository's bunfig.toml. Without this file the @softistx scope is read
 * anonymously and a private package answers 404. Bun expands the variable and
 * omits the token when it is unset (softistx/plugins#233).
 */
const CONSUMER_BUNFIG = `[install.scopes]
"@softistx" = { url = "https://registry.npmjs.org", token = "$NPM_SOFTISTX_READ_TOKEN" }
`;

/**
 * Installs the tarballs in `workdir` as a consumer would; false if the install
 * fails. `overrides` makes the packages resolve to each other's tarballs, not
 * to the registry's published versions. `stx-sdk` is a required peer of two
 * packages and resolves from the public registry like anything else — no
 * checkout next door, no special case.
 */
export async function installAsConsumer(
	workdir: string,
	packed: Packed,
): Promise<boolean> {
	const { overrides } = packed;
	const typescript = workspaceTypeScript(
		await Bun.file(join(ROOT, 'package.json')).json(),
	);
	const probe = {
		name: 'nxgt-core-artifact-probe',
		private: true,
		version: '0.0.0',
		type: 'module',
		dependencies: {
			...(await optionalPeersOf(packed)),
			...typescript,
			...overrides,
		},
		overrides,
		resolutions: overrides,
	};
	await Bun.write(
		join(workdir, 'package.json'),
		`${JSON.stringify(probe, null, 2)}\n`,
	);
	await Bun.write(join(workdir, 'bunfig.toml'), CONSUMER_BUNFIG);

	console.log('Installing them as a consumer would…');
	const install = await $`bun install`.cwd(workdir).quiet().nothrow();
	if (install.exitCode === 0) {
		const installed = Bun.file(
			join(workdir, 'node_modules/typescript/package.json'),
		);
		if (await installed.exists()) {
			console.log(`  typescript ${(await installed.json()).version}`);
		}
		return true;
	}
	console.error(`\n${install.stderr.toString().trim()}`);
	console.error(
		'\nThe install failed. A required peer on a package that is on no\n' +
			'registry is the usual cause — an optional one never fails an install.',
	);
	return false;
}

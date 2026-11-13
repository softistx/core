/**
 * A package that opts in to npm (`"nxgt": { "npm": true }`) is installed by
 * consumers that hold no GitHub token, from the public registry alone. Any
 * `@softistx/*` it depends on or peers lives on GitHub Packages, private, so
 * that install 404s, or a peer goes missing at import. Optional peers count
 * too: the subpath that needs one cannot be used from npm. The fix is to
 * publish the dependency to npm first, or to drop it.
 */
export function npmDependencyProblems(
	manifest: Record<string, unknown>,
): string[] {
	const nxgt = manifest['nxgt'] as Record<string, unknown> | undefined;
	if (nxgt?.['npm'] !== true) return [];
	const name = manifest['name'] as string;
	return ['dependencies', 'peerDependencies'].flatMap((field) =>
		Object.keys((manifest[field] as Record<string, string>) ?? {})
			.filter((dep) => dep.startsWith('@softistx/'))
			.map(
				(dep) =>
					`${name}: publishes to npm but ${field}.${dep} is on GitHub Packages only; ` +
					'a consumer installing from npm cannot resolve it',
			),
	);
}

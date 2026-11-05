/**
 * Whether the package's registry knows it: GitHub Packages (private, read with
 * `$GITHUB_TOKEN`) for `@softistx/*`, npm for the rest. A network failure
 * answers no.
 */
export async function onRegistry(name: string): Promise<boolean> {
	const github = name.startsWith('@softistx/');
	const res = await fetch(
		`${github ? 'https://npm.pkg.github.com' : 'https://registry.npmjs.org'}/${name.replace('/', '%2F')}`,
		{
			method: 'HEAD',
			headers: github
				? { authorization: `Bearer ${process.env['GITHUB_TOKEN'] ?? ''}` }
				: {},
		},
	).catch(() => null);
	return res?.ok ?? false;
}

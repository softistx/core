/**
 * Whether the registry that serves the package knows it. `@softistx/*` are on
 * GitHub Packages and need `$GITHUB_TOKEN`; the rest are on npm. A network
 * failure answers no; a missing token throws.
 */
export async function onRegistry(name: string): Promise<boolean> {
	const github = name.startsWith('@softistx/');
	const token = process.env['GITHUB_TOKEN'];
	if (github && !token) {
		throw new Error(`${name}: GITHUB_TOKEN is not set`);
	}
	const res = await fetch(
		`${github ? 'https://npm.pkg.github.com' : 'https://registry.npmjs.org'}/${name.replace('/', '%2F')}`,
		{
			method: 'HEAD',
			headers: github ? { authorization: `Bearer ${token}` } : {},
		},
	).catch(() => null);
	return res?.ok ?? false;
}

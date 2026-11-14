/**
 * Whether the registry that serves the package knows it. `@softistx/*` are on
 * npm.softistx.com and need `$NPM_REGISTRY_TOKEN` (or the publish token); the
 * rest are on npm. A network failure answers no; a missing token throws.
 */
export async function onRegistry(name: string): Promise<boolean> {
	const softistx = name.startsWith('@softistx/');
	const token =
		process.env['NPM_REGISTRY_TOKEN'] ??
		process.env['NPM_REGISTRY_PUBLISH_TOKEN'];
	if (softistx && !token) {
		throw new Error(`${name}: NPM_REGISTRY_TOKEN is not set`);
	}
	const res = await fetch(
		`${softistx ? 'https://npm.softistx.com' : 'https://registry.npmjs.org'}/${name.replace('/', '%2F')}`,
		{
			method: 'HEAD',
			headers: softistx ? { authorization: `Bearer ${token}` } : {},
		},
	).catch(() => null);
	return res?.ok ?? false;
}

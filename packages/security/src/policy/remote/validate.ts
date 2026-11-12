import type { RemotePolicyOptions } from './types';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export function assertSecure(name: string, value: string) {
	const url = new URL(value);
	if (url.protocol === 'https:') return;
	if (url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname)) return;
	throw new TypeError(
		`remotePolicy: \`${name}\` must be https (http only for localhost, 127.0.0.1 or ::1), got ${url.protocol}//${url.hostname}`,
	);
}

/** Constructor checks: where keys come from, and no cleartext URL. */
export function assertOptions(options: RemotePolicyOptions): void {
	if (!options.jwksUri && !options.issuer) {
		throw new TypeError('remotePolicy: give `jwksUri`, `issuer`, or both');
	}
	assertSecure('url', options.url);
	if (options.jwksUri) assertSecure('jwksUri', options.jwksUri);
	if (options.issuer) assertSecure('issuer', options.issuer);
}

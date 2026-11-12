import { RemotePolicyConfigError } from './errors';
import type { RemotePolicyOptions } from './types';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export function assertSecure(name: string, value: string) {
	const url = new URL(value);
	if (url.protocol === 'https:') return;
	if (url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname)) return;
	throw new RemotePolicyConfigError(
		`remotePolicy: \`${name}\` must be https (http only for localhost, 127.0.0.1 or ::1), got ${url.protocol}//${url.hostname}`,
	);
}

function assertDuration(name: string, value: unknown, allowInfinity: boolean) {
	if (value === undefined) return;
	const ok =
		typeof value === 'number' &&
		value > 0 &&
		(allowInfinity || Number.isFinite(value));
	if (ok) return;
	throw new RemotePolicyConfigError(
		`remotePolicy: \`${name}\` must be a number above 0${allowInfinity ? ' (or Infinity)' : ' and finite'}, got ${String(value)}`,
	);
}

/** Constructor checks: where keys come from, no cleartext URL, sane durations. */
export function assertOptions(options: RemotePolicyOptions): void {
	if (!options.jwksUri && !options.issuer) {
		throw new RemotePolicyConfigError(
			'remotePolicy: give `jwksUri`, `issuer`, or both',
		);
	}
	assertSecure('url', options.url);
	if (options.jwksUri) assertSecure('jwksUri', options.jwksUri);
	if (options.issuer) assertSecure('issuer', options.issuer);
	assertDuration('timeoutMs', options.timeoutMs, false);
	assertDuration('intervalMs', options.intervalMs, false);
	assertDuration('maxStaleMs', options.maxStaleMs, true);
}

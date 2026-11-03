import { DnsProviderError } from '../errors';
import type { DnsProvider } from '../types';
import { createProvider } from './provider';

const DEFAULT_TIMEOUT_MS = 10_000;

export interface CloudflareOptions {
	/** An API token with Zone:Read and DNS:Edit. Never stored on the provider. */
	token: string;
	/** Defaults to the global `fetch`. */
	fetch?: typeof fetch;
	/** Per-request timeout in milliseconds. Defaults to 10 000. */
	timeout?: number;
	/** Aborts every call of this provider. */
	signal?: AbortSignal;
}

/** A Cloudflare implementation of `DnsProvider` (API v4, fixed base URL). */
export function cloudflare(options: CloudflareOptions): DnsProvider {
	const { token, timeout = DEFAULT_TIMEOUT_MS, signal } = options;
	if (typeof token !== 'string' || token.trim() === '') {
		throw new DnsProviderError('INVALID', 'A Cloudflare token is required');
	}
	return createProvider({
		token,
		fetch: options.fetch ?? fetch,
		timeout,
		signal,
	});
}

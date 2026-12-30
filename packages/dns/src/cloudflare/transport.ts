import { DnsProviderError } from '../errors';
import { toError } from './errors';

export const BASE_URL = 'https://api.cloudflare.com/client/v4';

/** Everything a request needs; data only, no behaviour. */
export interface Context {
	token: string;
	fetch: typeof fetch;
	/** Per-request timeout in milliseconds. */
	timeout: number;
	signal?: AbortSignal | undefined;
}

export interface CfEnvelope {
	success?: boolean;
	errors?: { code?: number; message?: string }[];
	result?: unknown;
	result_info?: { total_pages?: number };
}

export async function call(
	ctx: Context,
	method: 'GET' | 'POST' | 'PUT',
	path: string,
	query?: Record<string, string>,
	body?: unknown,
): Promise<CfEnvelope> {
	const url = new URL(BASE_URL + path);
	for (const [k, v] of Object.entries(query ?? {})) {
		url.searchParams.set(k, v);
	}
	const signals = [AbortSignal.timeout(ctx.timeout)];
	if (ctx.signal) signals.push(ctx.signal);

	let res: Response;
	try {
		res = await ctx.fetch(url.toString(), {
			method,
			// A 3xx must not carry the API token elsewhere.
			redirect: 'error',
			headers: {
				Authorization: `Bearer ${ctx.token}`,
				'Content-Type': 'application/json',
				Accept: 'application/json',
			},
			body: body === undefined ? null : JSON.stringify(body),
			signal: AbortSignal.any(signals),
		});
	} catch {
		// The original error is dropped on purpose: it can echo the request.
		throw new DnsProviderError(
			'UNAVAILABLE',
			'Cloudflare could not be reached (network error, timeout or abort)',
		);
	}

	let envelope: CfEnvelope | undefined;
	try {
		envelope = (await res.json()) as CfEnvelope;
	} catch {
		envelope = undefined;
	}
	if (
		envelope !== undefined &&
		(typeof envelope !== 'object' ||
			envelope === null ||
			Array.isArray(envelope))
	) {
		if (res.ok) {
			throw new DnsProviderError(
				'UNAVAILABLE',
				'Cloudflare answered with an unexpected body',
				{ status: res.status },
			);
		}
		envelope = undefined;
	}

	if (res.ok && envelope?.success !== false) {
		if (envelope === undefined) {
			throw new DnsProviderError(
				'UNAVAILABLE',
				'Cloudflare answered with a body that is not JSON',
				{ status: res.status },
			);
		}
		return envelope;
	}
	throw toError(ctx, res, envelope);
}

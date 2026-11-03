import { DnsProviderError } from '../errors';
import type { CfEnvelope, Context } from './transport';

/** Removes the token from text we did not write, and caps its length. */
export function scrub(ctx: Context, text: string): string {
	return text.split(ctx.token).join('[redacted]').slice(0, 300);
}

export function toError(
	ctx: Context,
	res: Response,
	envelope?: CfEnvelope,
): DnsProviderError {
	const errors = Array.isArray(envelope?.errors) ? envelope.errors : [];
	const providerCodes = errors
		.map((e) => e.code)
		.filter((c): c is number => typeof c === 'number');
	const detail = errors
		.map((e) => (typeof e.message === 'string' ? e.message : ''))
		.filter(Boolean)
		.join('; ');
	const init = {
		status: res.status,
		...(providerCodes.length ? { providerCodes } : {}),
	};
	const say = (what: string) =>
		scrub(
			ctx,
			`Cloudflare ${res.status}: ${what}${detail ? ` (${detail})` : ''}`,
		);
	const { status } = res;
	if (status === 401 || status === 403) {
		return new DnsProviderError(
			'AUTH',
			say('the token is invalid or lacks permission'),
			init,
		);
	}
	if (status === 404) {
		return new DnsProviderError('NOT_FOUND', say('not found'), init);
	}
	if (status === 429) {
		const retryAfter = parseRetryAfter(res.headers.get('retry-after'));
		return new DnsProviderError('RATE_LIMITED', say('rate limited'), {
			...init,
			...(retryAfter !== undefined ? { retryAfter } : {}),
		});
	}
	if (status >= 500) {
		return new DnsProviderError('UNAVAILABLE', say('server error'), init);
	}
	return new DnsProviderError('INVALID', say('the request was refused'), init);
}

function parseRetryAfter(value: string | null): number | undefined {
	if (!value) return undefined;
	const seconds = Number(value);
	if (Number.isFinite(seconds) && seconds >= 0) return seconds;
	const date = Date.parse(value);
	if (Number.isNaN(date)) return undefined;
	return Math.max(0, Math.ceil((date - Date.now()) / 1000));
}

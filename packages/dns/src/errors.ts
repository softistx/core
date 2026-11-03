/** Why a provider call failed. */
export type DnsProviderErrorCode =
	| 'AUTH'
	| 'NOT_FOUND'
	| 'RATE_LIMITED'
	| 'INVALID'
	| 'UNAVAILABLE';

export interface DnsProviderErrorInit {
	/** The HTTP status the provider answered, when there was an answer. */
	status?: number;
	/** Seconds to wait before retrying, for `RATE_LIMITED` when the provider said. */
	retryAfter?: number;
	/** The provider's own error codes (Cloudflare's numeric ones). */
	providerCodes?: number[];
}

/**
 * The one error every `DnsProvider` throws. It never carries a `cause`, a
 * header or the credential: the message is built from the status and the
 * provider's own error messages, with the token scrubbed out.
 */
export class DnsProviderError extends Error {
	readonly code: DnsProviderErrorCode;
	readonly status?: number;
	readonly retryAfter?: number;
	readonly providerCodes?: number[];

	constructor(
		code: DnsProviderErrorCode,
		message: string,
		init: DnsProviderErrorInit = {},
	) {
		super(message);
		this.name = 'DnsProviderError';
		this.code = code;
		if (init.status !== undefined) this.status = init.status;
		if (init.retryAfter !== undefined) this.retryAfter = init.retryAfter;
		if (init.providerCodes !== undefined)
			this.providerCodes = init.providerCodes;
	}

	toJSON(): Record<string, unknown> {
		return {
			name: this.name,
			code: this.code,
			message: this.message,
			status: this.status,
			retryAfter: this.retryAfter,
			providerCodes: this.providerCodes,
		};
	}
}

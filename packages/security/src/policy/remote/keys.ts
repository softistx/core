import {
	createRemoteJWKSet,
	customFetch,
	type JSONWebKeySet,
	type RemoteJWKSet,
} from 'jose';
import { RemotePolicyError } from './errors';
import { assertSecure } from './validate';

export interface Keys {
	/** The resolver for the remote key set; discovers `jwks_uri` first when needed. */
	resolver(): Promise<RemoteJWKSet>;
	/** The key set last fetched, to store beside the token it verified. */
	jwks(): JSONWebKeySet | undefined;
}

export interface KeysOptions {
	/** Skips discovery when given. */
	jwksUri?: string;
	issuer?: string;
	fetch: typeof fetch;
	timeoutMs: number;
}

const trimSlashes = (value: string) => value.replace(/\/+$/, '');

async function discover(options: KeysOptions): Promise<string> {
	const issuer = options.issuer as string;
	const url = `${trimSlashes(issuer)}/.well-known/openid-configuration`;
	try {
		const response = await options.fetch(url, {
			headers: { accept: 'application/json' },
			signal: AbortSignal.timeout(options.timeoutMs),
		});
		if (!response.ok) throw new Error(`${url} answered ${response.status}`);
		const document = (await response.json()) as {
			issuer?: unknown;
			jwks_uri?: unknown;
		};
		if (
			typeof document.issuer !== 'string' ||
			trimSlashes(document.issuer) !== trimSlashes(issuer)
		) {
			throw new Error(
				`${url} names issuer ${String(document.issuer)}, not ${issuer}`,
			);
		}
		if (typeof document.jwks_uri !== 'string') {
			throw new Error(`${url} has no jwks_uri`);
		}
		assertSecure('discovered jwks_uri', document.jwks_uri);
		return document.jwks_uri;
	} catch (error) {
		throw new RemotePolicyError(
			'FETCH_FAILED',
			`discovery failed: ${error instanceof Error ? error.message : String(error)}`,
			{ cause: error },
		);
	}
}

/** Resolves signing keys from `jwksUri`, or from the issuer's discovery document, once. */
export function createKeys(options: KeysOptions): Keys {
	let set: Promise<RemoteJWKSet> | undefined;
	let current: RemoteJWKSet | undefined;
	return {
		resolver() {
			set ??= (async () => {
				const uri = options.jwksUri ?? (await discover(options));
				current = createRemoteJWKSet(new URL(uri), {
					timeoutDuration: options.timeoutMs,
					[customFetch]: (url, init) => options.fetch(url, init),
				});
				return current;
			})().catch((error) => {
				set = undefined;
				throw error;
			});
			return set;
		},
		jwks: () => current?.jwks(),
	};
}

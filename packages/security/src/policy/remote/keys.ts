import {
	createRemoteJWKSet,
	customFetch,
	type JSONWebKeySet,
	type RemoteJWKSet,
} from 'jose';
import { RemotePolicyError } from './errors';

export interface Keys {
	/** The resolver for the remote key set; discovers `jwks_uri` first when needed. */
	resolver(): Promise<RemoteJWKSet>;
	/** The key set last fetched, to store beside the token it verified. */
	jwks(): JSONWebKeySet | undefined;
}

export interface KeysOptions {
	jwksUri?: string;
	issuer?: string;
	fetch: typeof fetch;
}

async function discover(issuer: string, fetchImpl: typeof fetch) {
	const url = `${issuer.replace(/\/+$/, '')}/.well-known/openid-configuration`;
	try {
		const response = await fetchImpl(url, {
			headers: { accept: 'application/json' },
		});
		if (!response.ok) throw new Error(`${url} answered ${response.status}`);
		const document = (await response.json()) as { jwks_uri?: unknown };
		if (typeof document.jwks_uri !== 'string') {
			throw new Error(`${url} has no jwks_uri`);
		}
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
				const uri =
					options.jwksUri ??
					(await discover(options.issuer as string, options.fetch));
				current = createRemoteJWKSet(new URL(uri), {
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

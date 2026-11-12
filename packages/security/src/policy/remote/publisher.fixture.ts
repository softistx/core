import {
	exportJWK,
	generateKeyPair,
	type JSONWebKeySet,
	type JWTPayload,
	SignJWT,
} from 'jose';

export const URL_RULES = 'https://pub.test/rules';
export const URL_JWKS = 'https://pub.test/jwks';
export const ISSUER = 'https://pub.test';
export const TYP = 'rules+jwt';
export const AUDIENCE = 'svc';
export const T0 = 1_800_000_000_000;

export const rulesFor = (path: string) => ({
	rest: { [path]: { GET: { public: true } } },
});

/** A fake publisher: signs tokens, serves rules, the key set and discovery. */
export async function createPublisher(alg: 'ES256' | 'HS256' = 'ES256') {
	const { publicKey, privateKey } = await generateKeyPair('ES256');
	const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'ES256' };
	// In HS256 mode the key set advertises the shared secret as an `oct` key.
	const secret = new TextEncoder().encode('x'.repeat(32));
	const octKey = {
		kty: 'oct',
		k: Buffer.from(secret).toString('base64url'),
		kid: 'k1',
	};
	const jwks: JSONWebKeySet = { keys: [alg === 'HS256' ? octKey : jwk] };
	const state = {
		body: '',
		etag: undefined as string | undefined,
		status: 200,
		down: false,
		discoveryIssuer: ISSUER,
		calls: { rules: 0, jwks: 0, discovery: 0 },
		auth: [] as (string | null)[],
		conditional: [] as (string | null)[],
	};

	async function sign(
		claims: JWTPayload & { ver?: unknown; rules?: unknown },
		options: {
			typ?: string;
			aud?: string;
			iss?: string;
			/** Seconds; `null` leaves it out. Default: an hour after `T0`. */
			exp?: number | null;
			nbf?: number;
		} = {},
	) {
		const jwt = new SignJWT(claims)
			.setProtectedHeader({ alg, typ: options.typ ?? TYP, kid: 'k1' })
			.setAudience(options.aud ?? AUDIENCE)
			.setIssuer(options.iss ?? ISSUER);
		if (!('iat' in claims)) jwt.setIssuedAt(Math.floor(T0 / 1000));
		if (options.exp !== null) {
			jwt.setExpirationTime(options.exp ?? Math.floor(T0 / 1000) + 3600);
		}
		if (options.nbf) jwt.setNotBefore(options.nbf);
		if (alg === 'HS256') {
			return jwt.sign(secret);
		}
		return jwt.sign(privateKey);
	}

	const publish = async (
		ver: number,
		path = '/a',
		options?: Parameters<typeof sign>[1],
	) => {
		state.body = await sign(
			{ ver, rules: rulesFor(path), schema: 'v1' },
			options,
		);
		state.etag = `"v${ver}"`;
		return state.body;
	};

	const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
		const url = String(input);
		const headers = new Headers(init?.headers);
		if (url === URL_JWKS) {
			state.calls.jwks++;
			return Response.json(jwks);
		}
		if (url === `${ISSUER}/.well-known/openid-configuration`) {
			state.calls.discovery++;
			return Response.json({
				issuer: state.discoveryIssuer,
				jwks_uri: URL_JWKS,
			});
		}
		if (url !== URL_RULES) return new Response('', { status: 404 });
		state.calls.rules++;
		state.auth.push(headers.get('authorization'));
		state.conditional.push(headers.get('if-none-match'));
		if (state.down) throw new TypeError('network down');
		if (state.status !== 200) return new Response('', { status: state.status });
		if (state.etag && headers.get('if-none-match') === state.etag) {
			return new Response(null, { status: 304 });
		}
		return new Response(state.body, {
			headers: state.etag ? { etag: state.etag } : {},
		});
	}) as typeof fetch;

	return { sign, publish, state, jwks, fetch: fakeFetch };
}

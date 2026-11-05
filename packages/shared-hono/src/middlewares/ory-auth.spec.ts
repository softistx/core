import { describe, expect, test } from 'bun:test';
import { createOry, OryUnavailable } from '@nxgt/ory-sdk';
import { USER_HEADERS } from '@softistx/shared/models';
import { Hono } from 'hono';
import { createErrorHandler } from './error-handler';
import { oryAuth, toPrincipal, withOryUnavailable } from './ory-auth';

/**
 * Against a stubbed Ory — the mapping from `createOry`'s three answers
 * (principal, null, OryUnavailable) to what a route sees is the contract
 * here; `@nxgt/ory-sdk` has its own tests against the real stack.
 *
 * The mock-header branch, and the forged headers it must not read, are
 * `ory-auth.gateway.spec.ts`'s.
 */

type Reply = { status: number; body?: unknown } | Error;

function stack(replies: Record<string, Reply>) {
	const fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
		const path = new URL(new Request(input, init).url).pathname;
		const reply = replies[path];
		if (!reply) throw new Error(`no fixed reply for ${path}`);
		if (reply instanceof Error) throw reply;
		return new Response(
			reply.body === undefined ? null : JSON.stringify(reply.body),
			{ status: reply.status, headers: { 'content-type': 'application/json' } },
		);
	};
	return createOry({
		kratosPublicUrl: 'http://kratos.test:4433',
		ketoReadUrl: 'http://keto.test:4466',
		hydraAdminUrl: 'http://hydra.test:4445',
		fetch: fetch as typeof globalThis.fetch,
	});
}

const session = {
	id: 'sess-1',
	active: true,
	authenticator_assurance_level: 'aal1',
	identity: {
		id: 'idn-1',
		schema_id: 'user',
		schema_url: '',
		traits: { email: 'ada@example.test', name: { first: 'Ada', last: 'L' } },
		verifiable_addresses: [
			{ id: 'v', value: 'ada@example.test', verified: true, via: 'email' },
		],
	},
};

function app(replies: Record<string, Reply>) {
	const hono = new Hono();
	hono.onError(createErrorHandler((key) => key, { logToConsole: false }));
	hono.use('*', oryAuth(stack(replies)));
	hono.get('/me', (ctx) =>
		ctx.json({
			principal: ctx.get('principal') ?? null,
			ory: ctx.get('ory') ?? null,
			accessToken: ctx.get('accessToken') ?? null,
			claims: ctx.get(USER_HEADERS.CLAIMS) ?? null,
		}),
	);
	return hono;
}

describe('oryAuth', () => {
	test('a Kratos cookie becomes a session principal', async () => {
		const response = await app({
			'/sessions/whoami': { status: 200, body: session },
		}).request('/me', { headers: { cookie: 'ory_kratos_session=abc' } });

		expect(response.status).toBe(200);
		const body = await response.json();
		expect(body.principal).toMatchObject({
			id: 'idn-1',
			email: 'ada@example.test',
			username: 'ada@example.test',
			name: 'ada@example.test',
			firstName: 'Ada',
			lastName: 'L',
			authorities: [],
			roles: [],
			scopes: [],
		});
		expect(body.ory).toMatchObject({ subject: 'idn-1', kind: 'session' });
		expect(body.accessToken).toBeNull();
		expect(body.claims).toMatchObject({
			sub: 'idn-1',
			kind: 'session',
			email_verified: true,
		});
	});

	test('the claims it writes speak the Kratos vocabulary, `exp` in seconds', async () => {
		const expiresAt = new Date('2026-09-07T12:00:00.000Z');
		const response = await app({
			'/sessions/whoami': {
				status: 200,
				body: {
					...session,
					authenticator_assurance_level: 'aal2',
					expires_at: expiresAt.toISOString(),
				},
			},
		}).request('/me', { headers: { cookie: 'ory_kratos_session=abc' } });

		// One mapper with the GraphQL plugin — `claimsFromOryPrincipal` — so a
		// rule reads the same claims whichever transport carried the request.
		expect((await response.json()).claims).toEqual({
			sub: 'idn-1',
			kind: 'session',
			email: 'ada@example.test',
			email_verified: true,
			aal: 'aal2',
			exp: Math.floor(expiresAt.getTime() / 1000),
		});
	});

	test('`exp` is a NumericDate, which is what a rule can compare', async () => {
		const response = await app({
			'/sessions/whoami': {
				status: 200,
				body: { ...session, expires_at: '2026-09-07T12:00:00.000Z' },
			},
		}).request('/me', { headers: { cookie: 'ory_kratos_session=abc' } });

		// It used to be `expiresAt.toISOString()` under a field `PolicyClaims`
		// declares `number`, so `claims.exp < Date.now() / 1000` compared a
		// string to a number and was false for every value it could hold.
		expect(typeof (await response.json()).claims.exp).toBe('number');
	});

	test('a Bearer token becomes a token principal and is kept as accessToken', async () => {
		const response = await app({
			'/admin/oauth2/introspect': {
				status: 200,
				body: {
					active: true,
					sub: 'idn-1',
					client_id: 'app',
					scope: 'openid email',
				},
			},
		}).request('/me', { headers: { authorization: 'Bearer tok' } });

		const body = await response.json();
		expect(body.principal).toMatchObject({
			id: 'idn-1',
			clientId: 'app',
			scopes: ['openid', 'email'],
		});
		expect(body.ory).toMatchObject({ subject: 'idn-1', kind: 'token' });
		expect(body.accessToken).toBe('tok');
	});

	test('no credential is an anonymous caller, not an error', async () => {
		const response = await app({}).request('/me');
		expect(response.status).toBe(200);
		const body = await response.json();
		expect(body.principal).toBeNull();
		expect(body.ory).toBeNull();
	});

	test('a credential Ory does not honour is anonymous too', async () => {
		const response = await app({
			'/sessions/whoami': { status: 401, body: { error: {} } },
		}).request('/me', { headers: { cookie: 'ory_kratos_session=stale' } });
		expect(response.status).toBe(200);
		expect((await response.json()).principal).toBeNull();
	});

	test('an unreachable Ory is a 503, never an anonymous next()', async () => {
		for (const reply of [
			{ status: 502, body: {} },
			new TypeError('fetch failed'),
		]) {
			const response = await app({ '/sessions/whoami': reply }).request('/me', {
				headers: { cookie: 'ory_kratos_session=abc' },
			});
			expect(
				response.status,
				JSON.stringify(await response.clone().json()),
			).toBe(503);
			expect((await response.json()).message).toBe(
				'errors.service-unavailable',
			);
		}
	});
});

describe('withOryUnavailable', () => {
	test('turns an OryUnavailable thrown below the middleware into a 503', async () => {
		const hono = new Hono();
		hono.onError(
			withOryUnavailable(
				createErrorHandler((key) => key, { logToConsole: false }),
			),
		);
		hono.get('/keto-down', () => {
			throw new OryUnavailable('keto', 0, new TypeError('fetch failed'));
		});
		hono.get('/other', () => {
			throw new Error('unrelated');
		});

		const down = await hono.request('/keto-down');
		expect(down.status).toBe(503);
		expect((await down.json()).message).toBe('errors.service-unavailable');

		expect((await hono.request('/other')).status).toBe(500);
	});
});

describe('toPrincipal', () => {
	test('a client_credentials token has a client id for a name and no identity', () => {
		const principal = toPrincipal({
			subject: 'app',
			kind: 'token',
			scopes: ['read'],
			clientId: 'app',
		});
		expect(principal).toMatchObject({
			id: 'app',
			name: 'app',
			clientId: 'app',
			email: null,
			authorities: [],
		});
	});
});

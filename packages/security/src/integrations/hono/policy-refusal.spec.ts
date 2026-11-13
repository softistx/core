import { describe, expect, it } from 'bun:test';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { recordingLogger } from '../../policy/logger.fixtures';
import { mutableSource } from '../../policy/source/mutable-source.fixtures';
import { OUTAGE_MESSAGE } from '../../policy/source/outage';
import {
	POLICY_CLAIMS_KEY,
	type PolicyGuardOptions,
	policyGuard,
} from './policy-guard';
import { PolicyRefusal } from './policy-refusal';

/**
 * A copy of `isPolicyRefusal` from `@softistx/shared-exceptions`
 * (`src/policy-refusal.ts`), the check the shared error handlers run. Copied
 * rather than imported: this package depends on no `@softistx/*` package, not
 * even for its specs. Keep the two in step.
 */
function isPolicyRefusal(err: unknown): boolean {
	if (typeof err !== 'object' || err === null) return false;
	const candidate = err as Record<PropertyKey, unknown>;
	const status = candidate['status'];
	return (
		candidate[Symbol.for('@softistx/security/policy-refusal')] === true &&
		typeof status === 'number' &&
		Number.isInteger(status) &&
		status >= 400 &&
		status <= 599 &&
		typeof candidate['messageKey'] === 'string' &&
		typeof candidate['errorCode'] === 'string'
	);
}

const rules = {
	rest: {
		'/api/me': { GET: { authenticated: true } },
		'/api/admin': { GET: { authorities: [['ADMIN']] } },
		'/api/bookmarks/:id': {
			GET: {
				keto: [
					{
						permissions: [
							[{ namespace: 'Bookmark', permit: 'view', id: 'param.id' }],
						],
					},
				],
			},
		},
	},
};

const signedIn = { sub: 'idn-7', authorities: ['USER'] };

/** The guard behind a handler that keeps what it caught, and a caller set by `claims`. */
function appWith(
	rulesOrSource: unknown,
	options: PolicyGuardOptions = {},
	claims?: Record<string, unknown>,
) {
	const caught: unknown[] = [];
	const app = new Hono();
	app.onError((err, c) => {
		caught.push(err);
		return c.json({}, err instanceof HTTPException ? err.status : 500);
	});
	if (claims) {
		app.use('*', async (c, next) => {
			c.set(POLICY_CLAIMS_KEY as never, claims as never);
			await next();
		});
	}
	app.use('/api/*', policyGuard(rulesOrSource, options));
	app.all('/api/*', (c) => c.json({ ok: true }));
	return { app, caught };
}

const denyAll: PolicyGuardOptions = {
	permissions: () => ({
		subject: 'idn-7',
		evaluatePermissions: async () => false,
	}),
};

const cases = [
	{
		name: 'anonymous on an authenticated rule',
		path: '/api/me',
		build: () => appWith(rules),
		status: 401,
		errorCode: 'UNAUTHENTICATED',
		messageKey: 'errors.unauthenticated',
	},
	{
		name: 'a caller without the authority',
		path: '/api/admin',
		build: () => appWith(rules, {}, signedIn),
		status: 403,
		errorCode: 'FORBIDDEN',
		messageKey: 'errors.forbidden',
	},
	{
		name: 'a refused keto term',
		path: '/api/bookmarks/b1',
		build: () => appWith(rules, denyAll, signedIn),
		status: 404,
		errorCode: 'NOT_FOUND',
		messageKey: 'errors.not-found',
	},
	{
		name: 'a source that holds no policy',
		path: '/api/me',
		build: () => appWith(mutableSource(null).source, {}, signedIn),
		status: 503,
		errorCode: 'SERVICE_UNAVAILABLE',
		messageKey: 'errors.service-unavailable',
	},
] as const;

describe('PolicyRefusal — what policyGuard throws', () => {
	for (const each of cases) {
		it(`${each.name}: ${each.status} ${each.errorCode}`, async () => {
			const { app, caught } = each.build();
			const res = await app.request(each.path);
			expect(res.status).toBe(each.status);
			const [err] = caught;
			expect(err).toBeInstanceOf(PolicyRefusal);
			expect(err).toBeInstanceOf(HTTPException);
			const refusal = err as PolicyRefusal;
			expect(refusal.status).toBe(each.status);
			expect(refusal.errorCode).toBe(each.errorCode);
			expect(refusal.messageKey).toBe(each.messageKey);
			expect(refusal.message).toBe(each.messageKey);
			expect(typeof refusal.debugMessage).toBe('string');
			expect(PolicyRefusal.is(err)).toBe(true);
			expect(isPolicyRefusal(err)).toBe(true);
		});
	}

	it('answers its status and key with no error handler of its own', async () => {
		const app = new Hono();
		app.use('/api/*', policyGuard(rules));
		app.get('/api/*', (c) => c.json({ ok: true }));
		const res = await app.request('/api/me');
		expect(res.status).toBe(401);
		expect(await res.text()).toBe('errors.unauthenticated');
	});

	it('JSON.stringify carries neither the reason nor the refusal fields', () => {
		const refusal = new PolicyRefusal(
			'FORBIDDEN',
			'errors.forbidden',
			'Insufficient authorities for GET /api/admin',
		);
		const wire = JSON.stringify(refusal);
		expect(wire).not.toContain('Insufficient authorities');
		expect(wire).not.toContain('debugMessage');
		expect(Object.keys(refusal)).not.toContain('messageKey');
		expect(Object.keys(refusal)).not.toContain('errorCode');
		expect(refusal.debugMessage).toBe(
			'Insufficient authorities for GET /api/admin',
		);
		expect(isPolicyRefusal(refusal)).toBe(true);
		expect(PolicyRefusal.is(refusal)).toBe(true);
	});

	it('is() refuses what carries no brand', () => {
		expect(PolicyRefusal.is(new HTTPException(403))).toBe(false);
		expect(PolicyRefusal.is(new Error('errors.forbidden'))).toBe(false);
		expect(PolicyRefusal.is(null)).toBe(false);
		expect(PolicyRefusal.is('FORBIDDEN')).toBe(false);
	});

	it('is() accepts the brand of another copy of the package', () => {
		const foreign = Object.assign(new Error('errors.forbidden'), {
			[Symbol.for('@softistx/security/policy-refusal')]: true,
		});
		expect(PolicyRefusal.is(foreign)).toBe(true);
	});
});

describe('policyGuard options', () => {
	it('getClaims is where the guard reads the caller', async () => {
		const app = new Hono();
		app.use('*', async (c, next) => {
			c.set('caller' as never, signedIn as never);
			await next();
		});
		app.use(
			'/api/*',
			policyGuard(rules, { getClaims: (c) => c.get('caller' as never) }),
		);
		app.get('/api/*', (c) => c.json({ ok: true }));
		expect((await app.request('/api/me')).status).toBe(200);
	});

	it('getClaims replaces POLICY_CLAIMS_KEY rather than adding to it', async () => {
		const { app } = appWith(rules, { getClaims: () => undefined }, signedIn);
		expect((await app.request('/api/me')).status).toBe(401);
	});

	it('the logger receives the DENY and the ALLOW decisions', async () => {
		const { logger, lines } = recordingLogger();
		const { app } = appWith(rules, { logger }, signedIn);
		await app.request('/api/admin');
		await app.request('/api/me');
		expect(lines.error).toEqual([
			expect.stringContaining('Policy DENY: GET /api/admin, user: idn-7'),
		]);
		expect(lines.info).toEqual([
			expect.stringContaining('Policy ALLOW: GET /api/me, user: idn-7'),
		]);
	});

	it('the logger receives UNAUTHENTICATED at error', async () => {
		const { logger, lines } = recordingLogger();
		const { app } = appWith(rules, { logger });
		await app.request('/api/me');
		expect(lines.error).toEqual([
			expect.stringContaining('Policy UNAUTHENTICATED: GET /api/me'),
		]);
	});

	it('the logger receives the outage', async () => {
		const { logger, lines } = recordingLogger();
		const { app } = appWith(mutableSource(null).source, { logger }, signedIn);
		await app.request('/api/me');
		expect(lines.error).toEqual([OUTAGE_MESSAGE]);
	});

	it('no logger: every decision and the outage go through without throwing', async () => {
		const { app } = appWith(rules, {}, signedIn);
		expect((await app.request('/api/me')).status).toBe(200);
		expect((await app.request('/api/admin')).status).toBe(403);
		const down = appWith(mutableSource(null).source, {}, signedIn);
		expect((await down.app.request('/api/me')).status).toBe(503);
	});
});

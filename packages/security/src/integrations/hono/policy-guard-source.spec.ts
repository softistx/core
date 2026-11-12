import { describe, expect, it } from 'bun:test';
import { USER_HEADERS } from '@softistx/shared/models';
import { CustomException } from '@softistx/shared-exceptions';
import { Hono } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { mutableSource } from '../../policy/source/mutable-source.fixture';
import { policyGuard } from './policy-guard';

function appWith(rulesOrSource: unknown) {
	const app = new Hono();
	const reached: string[] = [];
	app.onError((err, c) =>
		err instanceof CustomException
			? c.json({ message: err.message }, err.code as ContentfulStatusCode)
			: c.json({ error: err.message }, 500),
	);
	app.use('*', async (c, next) => {
		c.set(
			USER_HEADERS.CLAIMS as never,
			{ sub: 'user-1', authorities: ['USER'] } as never,
		);
		await next();
	});
	app.use('/api/*', policyGuard(rulesOrSource));
	app.all('/api/*', (c) => {
		reached.push(c.req.path);
		return c.json({ ok: true });
	});
	return { app, reached };
}

const allow = { rest: { '/api/x': { GET: { authenticated: true } } } };
const adminOnly = {
	rest: { '/api/x': { GET: { authorities: [['ADMIN']] } } },
};

describe('policyGuard over a PolicySource', () => {
	it('swaps the rules without rebuilding the app', async () => {
		const held = mutableSource(allow);
		const { app, reached } = appWith(held.source);
		expect((await app.request('/api/x')).status).toBe(200);
		held.set(adminOnly);
		expect((await app.request('/api/x')).status).toBe(403);
		held.set(allow);
		expect((await app.request('/api/x')).status).toBe(200);
		expect(reached).toEqual(['/api/x', '/api/x']);
	});

	it('answers 503 while the source holds none, and never reaches the handler', async () => {
		const held = mutableSource(null);
		const { app, reached } = appWith(held.source);
		const res = await app.request('/api/x');
		expect(res.status).toBe(503);
		expect((await res.json()).message).toBe('errors.service-unavailable');
		expect(reached).toEqual([]);
		held.set(allow);
		expect((await app.request('/api/x')).status).toBe(200);
	});

	it('answers 503 once the source withdraws its policy, even for an open path', async () => {
		const held = mutableSource({
			rest: { '/api/y': { GET: { public: true } } },
		});
		const { app, reached } = appWith(held.source);
		expect((await app.request('/api/y')).status).toBe(200);
		held.set(null);
		expect((await app.request('/api/y')).status).toBe(503);
		expect((await app.request('/api/unknown')).status).toBe(503);
		expect(reached).toEqual(['/api/y']);
	});

	it('keeps raw rules working as before (no 503, compiled at call time)', async () => {
		const { app } = appWith(allow);
		expect((await app.request('/api/x')).status).toBe(200);
		expect(() => policyGuard({ rest: 'nope' })).toThrow();
	});
});

import { describe, expect, it } from 'bun:test';
import { Hono } from 'hono';
import { recordingLogger } from '../../policy/logger.fixtures';
import { mutableSource } from '../../policy/source/mutable-source.fixtures';
import { OUTAGE_MESSAGE } from '../../policy/source/outage';
import {
	POLICY_CLAIMS_KEY,
	type PolicyGuardOptions,
	policyGuard,
} from './policy-guard';
import { answerRefusal } from './refusal-handler.fixtures';

function appWith(rulesOrSource: unknown, options?: PolicyGuardOptions) {
	const app = new Hono();
	const reached: string[] = [];
	app.onError(answerRefusal);
	app.use('*', async (c, next) => {
		c.set(
			POLICY_CLAIMS_KEY as never,
			{ sub: 'user-1', authorities: ['USER'] } as never,
		);
		await next();
	});
	app.use('/api/*', policyGuard(rulesOrSource, options));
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

	it('throws for raw rules with an unknown top-level key, naming it', () => {
		expect(() =>
			appWith({ rule: { '/a': { GET: { authenticated: true } } } }),
		).toThrow(/rule/);
	});

	it('throws for an unbranded { current, subscribe } instead of allowing everything', () => {
		const lookalike = { current: () => null, subscribe: () => () => {} };
		expect(() => policyGuard(lookalike)).toThrow('not a valid PolicySource');
	});

	it('logs the outage once per withdrawal, not once per request', async () => {
		const held = mutableSource(allow);
		const { logger, lines } = recordingLogger();
		const { app } = appWith(held.source, { logger });
		await app.request('/api/x');
		held.set(null);
		for (let i = 0; i < 3; i++) await app.request('/api/x');
		expect(lines.error).toEqual([OUTAGE_MESSAGE]);
		held.set(allow);
		await app.request('/api/x');
		held.set(null);
		await app.request('/api/x');
		expect(lines.error).toEqual([OUTAGE_MESSAGE, OUTAGE_MESSAGE]);
	});
});

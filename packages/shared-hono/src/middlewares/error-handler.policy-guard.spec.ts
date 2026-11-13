import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import {
	POLICY_CLAIMS_KEY,
	PolicyRefusal,
	policyGuard,
} from '@softistx/security/integrations/hono';
import { isPolicyRefusal } from '@softistx/shared-exceptions';
import { logger } from '@softistx/shared-logging';
import { Hono } from 'hono';
import { env, rawEnv } from '../env';
import { createErrorHandler } from './error-handler';

/**
 * A real `policyGuard` refusal through `createErrorHandler`, not a hand-built
 * one: if `PolicyRefusal` (security) and `isPolicyRefusal` (shared-exceptions)
 * drift apart, the refusal stops answering its own status here.
 */
const translate = (key: string): string => `t(${key})`;

const rules = { rest: { '/api/admin': { GET: { authorities: [['ADMIN']] } } } };

const call = async () => {
	const app = new Hono();
	app.onError(createErrorHandler(translate));
	app.use('*', async (c, next) => {
		c.set(
			POLICY_CLAIMS_KEY as never,
			{
				sub: 'user-1',
				authorities: ['USER'],
			} as never,
		);
		await next();
	});
	app.use('/api/*', policyGuard(rules));
	app.get('/api/admin', (c) => c.json({ ok: true }));
	const response = await app.request('/api/admin');
	return { response, body: (await response.json()) as Record<string, unknown> };
};

let errorSpy: ReturnType<typeof spyOn>;
const originalNodeEnv = env.NODE_ENV;
const originalRawNodeEnv = rawEnv.NODE_ENV;

beforeEach(() => {
	errorSpy = spyOn(logger, 'error').mockImplementation((() => logger) as never);
});

afterEach(() => {
	errorSpy.mockRestore();
	env.NODE_ENV = originalNodeEnv;
	rawEnv.NODE_ENV = originalRawNodeEnv;
});

describe('createErrorHandler — a real policyGuard refusal', () => {
	test('a PolicyRefusal is what isPolicyRefusal recognises', () => {
		expect(
			isPolicyRefusal(new PolicyRefusal('FORBIDDEN', 'errors.forbidden')),
		).toBe(true);
	});

	test('answers 403 with the translated messageKey and no debugMessage in production', async () => {
		rawEnv.NODE_ENV = 'production';
		env.NODE_ENV = 'production';
		const { response, body } = await call();
		expect(response.status).toBe(403);
		expect(body).toMatchObject({
			status: 403,
			message: 't(errors.forbidden)',
		});
		expect(body).not.toHaveProperty('debugMessage');
	});
});

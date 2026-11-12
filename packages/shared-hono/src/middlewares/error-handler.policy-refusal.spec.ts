import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { USER_HEADERS } from '@softistx/shared/models';
import { logger } from '@softistx/shared-logging';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { env, rawEnv } from '../env';
import { createErrorHandler } from './error-handler';

/**
 * A `@softistx/security` 5.0 `PolicyRefusal`, built by hand: this package
 * recognises it by shape and never imports that package.
 */
const BRAND = Symbol.for('@softistx/security/policy-refusal');

const translate = (key: string): string => `t(${key})`;

type Fields = { messageKey: string; errorCode: string; debugMessage?: string };

const refusal = (
	status: 401 | 403 | 404 | 503,
	fields: Fields,
	branded: boolean,
) => {
	const error = new HTTPException(status, { message: fields.messageKey });
	return Object.assign(error, fields, branded ? { [BRAND]: true } : {});
};

const call = async (error: Error) => {
	const hono = new Hono();
	hono.get('/boom', () => {
		throw error;
	});
	hono.onError(createErrorHandler(translate));
	const response = await hono.request('/boom');
	return { response, body: (await response.json()) as Record<string, unknown> };
};

let errorSpy: ReturnType<typeof spyOn>;
const originalNodeEnv = env.NODE_ENV;
const originalRawNodeEnv = rawEnv.NODE_ENV;

beforeEach(() => {
	errorSpy = spyOn(logger, 'error').mockImplementation((() => logger) as never);
	rawEnv.NODE_ENV = 'development';
	env.NODE_ENV = 'development';
});

afterEach(() => {
	errorSpy.mockRestore();
	env.NODE_ENV = originalNodeEnv;
	rawEnv.NODE_ENV = originalRawNodeEnv;
});

describe.each([
	['symbol-branded', true],
	['shape-only', false],
] as const)('createErrorHandler — a %s policy refusal', (_name, branded) => {
	test.each([
		[401, 'errors.unauthenticated', 'UNAUTHENTICATED'],
		[403, 'errors.forbidden', 'FORBIDDEN'],
		[404, 'errors.not-found', 'NOT_FOUND'],
		[503, 'errors.service-unavailable', 'SERVICE_UNAVAILABLE'],
	] as const)(
		'%d answers its status and the translated key',
		async (status, messageKey, errorCode) => {
			const { response, body } = await call(
				refusal(status, { messageKey, errorCode }, branded),
			);
			expect(response.status).toBe(status);
			expect(body).toMatchObject({ status, message: `t(${messageKey})` });
			expect(body['timestamp']).toEqual(expect.any(String));
		},
	);

	test('carries the debugMessage in development and not in production', async () => {
		const error = refusal(
			403,
			{
				messageKey: 'errors.forbidden',
				errorCode: 'FORBIDDEN',
				debugMessage: 'rule deny-all',
			},
			branded,
		);
		expect((await call(error)).body['debugMessage']).toBe('rule deny-all');
		rawEnv.NODE_ENV = 'production';
		expect((await call(error)).body).not.toHaveProperty('debugMessage');
	});
});

test('a plain HTTPException without those fields keeps the old path', async () => {
	const { response, body } = await call(
		new HTTPException(403, { message: 'errors.forbidden' }),
	);
	expect(response.status).toBe(403);
	expect(body['message']).toBe('errors.forbidden');
});

test('USER_HEADERS.CLAIMS stays X-Claims: @softistx/security hard-codes it as POLICY_CLAIMS_KEY', () => {
	expect(USER_HEADERS.CLAIMS).toBe('X-Claims');
});

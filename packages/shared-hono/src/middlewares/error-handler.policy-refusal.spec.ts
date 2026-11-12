import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { USER_HEADERS } from '@softistx/shared/models';
import { logger } from '@softistx/shared-logging';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { env, rawEnv } from '../env';
import { createErrorHandler } from './error-handler';

/**
 * A `@softistx/security` 5.0 `PolicyRefusal`, built by hand: this package
 * recognises it by its brand symbol and never imports that package.
 */
const BRAND = Symbol.for('@softistx/security/policy-refusal');

const translate = (key: string): string => `t(${key})`;

type Fields = { messageKey: string; errorCode: string; debugMessage?: string };

const refusal = (status: number, fields: Partial<Fields>) => {
	const error = new HTTPException(
		status as 403,
		fields.messageKey === undefined ? {} : { message: fields.messageKey },
	);
	return Object.assign(error, fields, { [BRAND]: true });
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

describe('createErrorHandler — a branded policy refusal', () => {
	test.each([
		[401, 'errors.unauthenticated', 'UNAUTHENTICATED'],
		[403, 'errors.forbidden', 'FORBIDDEN'],
		[404, 'errors.not-found', 'NOT_FOUND'],
		[503, 'errors.service-unavailable', 'SERVICE_UNAVAILABLE'],
	] as const)(
		'%d answers its status and the translated key',
		async (status, messageKey, errorCode) => {
			const { response, body } = await call(
				refusal(status, { messageKey, errorCode }),
			);
			expect(response.status).toBe(status);
			expect(body).toMatchObject({ status, message: `t(${messageKey})` });
			expect(body['timestamp']).toEqual(expect.any(String));
		},
	);

	test('carries the debugMessage in development and not in production', async () => {
		const error = refusal(403, {
			messageKey: 'errors.forbidden',
			errorCode: 'FORBIDDEN',
			debugMessage: 'rule deny-all',
		});
		expect((await call(error)).body['debugMessage']).toBe('rule deny-all');
		rawEnv.NODE_ENV = 'production';
		expect((await call(error)).body).not.toHaveProperty('debugMessage');
	});
});

describe('createErrorHandler — not a policy refusal', () => {
	test('the fields without the brand take the HTTPException path', async () => {
		const error = Object.assign(
			new HTTPException(403, { message: 'plain message' }),
			{ messageKey: 'errors.forbidden', errorCode: 'FORBIDDEN' },
		);
		const { response, body } = await call(error);
		expect(response.status).toBe(403);
		expect(body['message']).toBe('plain message');
	});

	test.each([0, 200, Number.NaN, '403'])(
		'a branded error with status %p takes the 500 path',
		async (status) => {
			const error = Object.assign(new Error('boom'), {
				[BRAND]: true,
				status,
				messageKey: 'errors.forbidden',
				errorCode: 'FORBIDDEN',
			});
			expect((await call(error)).response.status).toBe(500);
		},
	);

	test('a branded error with no messageKey takes the 500 path', async () => {
		const error = Object.assign(new Error('boom'), {
			[BRAND]: true,
			status: 403,
			errorCode: 'FORBIDDEN',
		});
		expect((await call(error)).response.status).toBe(500);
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

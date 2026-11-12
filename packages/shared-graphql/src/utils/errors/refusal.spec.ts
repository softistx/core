import { describe, expect, it } from 'bun:test';
import { GraphQLError } from 'graphql';
import { HTTPException } from 'hono/http-exception';
import { createFormatError } from './format-error';
import { createMaskError } from './mask-error';

/**
 * A `@softistx/security` 5.0 `PolicyRefusal`, built by hand: this package
 * recognises it by shape and never imports that package.
 */
const BRAND = Symbol.for('@softistx/security/policy-refusal');

const translate = (key: string) => `t(${key})`;
const mask = createMaskError(translate as never);
const formatDev = createFormatError(translate as never);
const formatProd = createFormatError(translate as never, true);

const refusal = (branded: boolean, status: 401 | 403 | 404 | 503 = 403) =>
	Object.assign(
		new HTTPException(status, { message: 'errors.forbidden' }),
		{
			messageKey: 'errors.forbidden',
			errorCode: 'FORBIDDEN',
			debugMessage: 'rule deny-all',
		},
		branded ? { [BRAND]: true } : {},
	);

const wrapped = (original: Error) =>
	new GraphQLError(original.message, { originalError: original, path: ['n'] });

describe.each([
	['symbol-branded', true],
	['shape-only', false],
] as const)('a %s policy refusal', (_name, branded) => {
	it('createMaskError: translated message, code, http status, debugMessage only in dev', () => {
		const dev = mask(wrapped(refusal(branded)), 'Unexpected error.', true);
		expect(dev).toBeInstanceOf(GraphQLError);
		expect((dev as GraphQLError).message).toBe('t(errors.forbidden)');
		expect((dev as GraphQLError).path).toEqual(['n']);
		expect((dev as GraphQLError).extensions).toEqual({
			code: 'FORBIDDEN',
			http: { status: 403 },
			debugMessage: 'rule deny-all',
		});
		const prod = mask(
			wrapped(refusal(branded, 503)),
			'Unexpected error.',
			false,
		);
		expect((prod as GraphQLError).extensions).toEqual({
			code: 'FORBIDDEN',
			http: { status: 503 },
		});
	});

	it('createFormatError: translated message, code and http status; no debugMessage in production', () => {
		const original = wrapped(refusal(branded));
		const formatted = {
			message: original.message,
			extensions: { code: 'INTERNAL_SERVER_ERROR' },
		};
		const dev = formatDev(formatted, original);
		expect(dev.message).toBe('t(errors.forbidden)');
		expect(dev.extensions).toMatchObject({
			code: 'FORBIDDEN',
			http: { status: 403 },
			debugMessage: 'rule deny-all',
		});
		const prod = formatProd(formatted, original);
		expect(prod.message).toBe('t(errors.forbidden)');
		expect(prod.extensions).toEqual({
			code: 'FORBIDDEN',
			http: { status: 403 },
		});
	});
});

describe('a plain HTTPException without the refusal fields', () => {
	it('is not taken for a refusal', () => {
		const plain = new HTTPException(403, { message: 'errors.forbidden' });
		const masked = mask(wrapped(plain), 'Unexpected error.', false);
		expect((masked as GraphQLError).message).toBe('Unexpected error.');
	});
});

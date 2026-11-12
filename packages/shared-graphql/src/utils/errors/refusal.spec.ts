import { describe, expect, it } from 'bun:test';
import { GraphQLError } from 'graphql';
import { HTTPException } from 'hono/http-exception';
import { createFormatError } from './format-error';
import { createMaskError } from './mask-error';

/**
 * A `@softistx/security` 5.0 `PolicyRefusal`, built by hand: this package
 * recognises it by its brand symbol and never imports that package.
 */
const BRAND = Symbol.for('@softistx/security/policy-refusal');

const translate = (key: string) => `t(${key})`;
const mask = createMaskError(translate as never);
const formatDev = createFormatError(translate as never);
const formatProd = createFormatError(translate as never, true);

const fields = {
	messageKey: 'errors.forbidden',
	errorCode: 'FORBIDDEN',
	debugMessage: 'rule deny-all',
};

const refusal = (status: 401 | 403 | 404 | 503 = 403) =>
	Object.assign(
		new HTTPException(status, { message: 'errors.forbidden' }),
		fields,
		{ [BRAND]: true },
	);

const wrapped = (original: Error) =>
	new GraphQLError(original.message, { originalError: original, path: ['n'] });

describe('a branded policy refusal', () => {
	it('createMaskError: translated message, code, http status, debugMessage only in dev', () => {
		const dev = mask(wrapped(refusal()), 'Unexpected error.', true);
		expect(dev).toBeInstanceOf(GraphQLError);
		expect((dev as GraphQLError).message).toBe('t(errors.forbidden)');
		expect((dev as GraphQLError).path).toEqual(['n']);
		expect((dev as GraphQLError).extensions).toEqual({
			code: 'FORBIDDEN',
			http: { status: 403 },
			debugMessage: 'rule deny-all',
		});
		const prod = mask(wrapped(refusal(503)), 'Unexpected error.', false);
		expect((prod as GraphQLError).extensions).toEqual({
			code: 'FORBIDDEN',
			http: { status: 503 },
		});
	});

	it('createFormatError: translated message, code and http status; no debugMessage in production', () => {
		const original = wrapped(refusal());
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

describe('not a policy refusal', () => {
	it('an HTTPException or GraphQLError with the fields but no brand is masked as before', () => {
		const plain = Object.assign(
			new HTTPException(403, { message: 'errors.forbidden' }),
			fields,
		);
		const masked = mask(wrapped(plain), 'Unexpected error.', false);
		expect((masked as GraphQLError).message).toBe('Unexpected error.');
		const gql = Object.assign(new GraphQLError('on purpose'), {
			status: 403,
			messageKey: 'errors.forbidden',
			errorCode: 'FORBIDDEN',
		});
		expect(
			(mask(gql, 'Unexpected error.', false) as GraphQLError).message,
		).toBe('on purpose');
		const formatted = formatDev(
			{ message: 'x', extensions: { code: 'INTERNAL_SERVER_ERROR' } },
			wrapped(plain),
		);
		expect(formatted.extensions).toEqual({ code: 'INTERNAL_SERVER_ERROR' });
	});

	it.each([0, 200, Number.NaN, '403'])(
		'a branded error with status %p is masked',
		(status) => {
			const bad = Object.assign(new Error('boom'), fields, {
				[BRAND]: true,
				status,
			});
			expect(
				(mask(wrapped(bad), 'Unexpected error.', false) as GraphQLError)
					.message,
			).toBe('Unexpected error.');
		},
	);

	it('a branded error with no messageKey is masked', () => {
		const bad = Object.assign(new Error('boom'), {
			[BRAND]: true,
			status: 403,
			errorCode: 'FORBIDDEN',
		});
		expect(
			(mask(wrapped(bad), 'Unexpected error.', false) as GraphQLError).message,
		).toBe('Unexpected error.');
	});
});

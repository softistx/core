import { describe, expect, it } from 'bun:test';
import {
	type ExecutionResult,
	type GraphQLError,
	GraphQLObjectType,
	GraphQLSchema,
	GraphQLString,
	graphql,
} from 'graphql';
import type { PolicyClaims } from '../claims.types';
import { recordingLogger } from '../logger.fixtures';
import { mutableSource } from '../source/mutable-source.fixtures';
import type { GuardOptions } from './guard';
import { applyGraphqlPolicy } from './resolvers';

/**
 * softistx/nxgt-core#388: a refusal put the rule's reason in
 * `extensions.reason`, and a FORBIDDEN one used it as its `message`. A
 * `GraphQLError` thrown on purpose passes `createMaskError` unchanged, so the
 * reason reached the client. It now stays in the log and on the error as
 * `debugMessage`, which is never serialised.
 */
function schema() {
	return new GraphQLSchema({
		query: new GraphQLObjectType({
			name: 'Query',
			fields: {
				secret: { type: GraphQLString, resolve: () => 'secret' },
				open: { type: GraphQLString, resolve: () => 'open' },
			},
		}),
	});
}

const RULES = {
	global: { unmatched: 'deny' },
	graphql: {
		Query: {
			secret: { authenticated: true, authorities: [['ADMIN']] },
		},
	},
};

const signedIn = (): PolicyClaims => ({ sub: 'user-1', authorities: [] });

async function refusalOf(
	rules: unknown,
	source: string,
	getClaims: () => PolicyClaims,
	options: Partial<GuardOptions> = {},
) {
	const { logger, lines } = recordingLogger();
	const guarded = applyGraphqlPolicy(schema(), rules, {
		getClaims,
		logger,
		...options,
	});
	const result: ExecutionResult = await graphql({ schema: guarded, source });
	const error = result.errors?.[0] as GraphQLError;
	const refusal = error.originalError as GraphQLError & {
		debugMessage: string;
		messageKey: string;
		errorCode: string;
		status: number;
	};
	return { error, refusal, wire: JSON.stringify(error), lines };
}

describe('a GraphQL policy refusal (#388)', () => {
	it('answers FORBIDDEN with the message key, never the rule’s reason', async () => {
		const { error, refusal, wire, lines } = await refusalOf(
			RULES,
			'{ secret }',
			signedIn,
		);

		expect(error.message).toBe('errors.forbidden');
		expect(error.extensions).toEqual({ code: 'FORBIDDEN' });
		expect(refusal.debugMessage).toContain('Insufficient authorities');
		expect(wire).not.toContain('Insufficient authorities');
		expect(wire).not.toContain('reason');
		expect(lines.error.join('\n')).toContain(refusal.debugMessage);
		expect(lines.error.join('\n')).toContain(
			'Policy DENY: Query.secret, user: user-1, reason:',
		);
	});

	it('answers a keto rung with onDeny NOT_FOUND as a branded 404, reason off the wire', async () => {
		const keto = {
			graphql: {
				Query: {
					secret: {
						keto: [
							{
								permissions: [
									[{ namespace: 'Secret', permit: 'view', id: 'args.id' }],
								],
								onDeny: 'NOT_FOUND',
							},
						],
					},
				},
			},
		};
		const { error, refusal, wire } = await refusalOf(
			keto,
			'{ secret }',
			signedIn,
			{
				permissions: () => ({
					subject: 'user-1',
					evaluatePermissions: async () => false,
				}),
			},
		);
		const brand = Symbol.for('@softistx/security/policy-refusal');

		expect((refusal as unknown as Record<symbol, unknown>)[brand]).toBe(true);
		expect(refusal.status).toBe(404);
		expect(refusal.errorCode).toBe('NOT_FOUND');
		expect(refusal.messageKey).toBe('errors.not-found');
		expect(error.message).toBe('errors.not-found');
		expect(error.extensions).toEqual({ code: 'NOT_FOUND' });
		expect(refusal.debugMessage.length).toBeGreaterThan(0);
		expect(wire).not.toContain(refusal.debugMessage);
		expect(wire).not.toContain('reason');
	});

	it('keeps the reason of an unmatched root field off the wire', async () => {
		const { error, refusal, wire } = await refusalOf(
			RULES,
			'{ open }',
			signedIn,
		);

		expect(error.message).toBe('errors.forbidden');
		expect(refusal.debugMessage).toContain('Query.open');
		expect(wire).not.toContain('No rule matched');
		expect(wire).not.toContain('reason');
	});

	it('keeps the reason of an UNAUTHENTICATED refusal off the wire', async () => {
		const { error, refusal, wire, lines } = await refusalOf(
			RULES,
			'{ secret }',
			() => ({}) as PolicyClaims,
		);

		expect(error.message).toBe('errors.unauthenticated');
		expect(error.extensions).toEqual({ code: 'UNAUTHENTICATED' });
		expect(refusal.debugMessage.length).toBeGreaterThan(0);
		expect(wire).not.toContain(refusal.debugMessage);
		expect(wire).not.toContain('reason');
		expect(lines.error.join('\n')).toContain(refusal.debugMessage);
	});

	it('keeps the outage reason off the wire', async () => {
		const held = mutableSource(null);
		const { error, wire } = await refusalOf(
			held.source,
			'{ secret }',
			signedIn,
		);

		expect(error.message).toBe('errors.service-unavailable');
		expect(error.extensions).toEqual({
			code: 'SERVICE_UNAVAILABLE',
			http: { status: 503 },
		});
		expect(wire).not.toContain('holds no policy');
		expect(wire).not.toContain('reason');
	});

	it('is branded as a policy refusal, as `isPolicyRefusal` reads it', async () => {
		const { refusal } = await refusalOf(RULES, '{ secret }', signedIn);
		const brand = Symbol.for('@softistx/security/policy-refusal');

		expect((refusal as unknown as Record<symbol, unknown>)[brand]).toBe(true);
		expect(refusal.status).toBe(403);
		expect(refusal.messageKey).toBe('errors.forbidden');
		expect(refusal.errorCode).toBe('FORBIDDEN');
	});
});

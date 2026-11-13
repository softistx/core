import { describe, expect, it } from 'bun:test';
import { dirname } from 'node:path';
import { applyGraphqlPolicy } from '@softistx/security/policy/graphql';
import { type GraphQLError, locatedError } from 'graphql';
import { createFormatError } from './format-error';
import { createMaskError } from './mask-error';

/**
 * `refusal.spec.ts` builds a refusal by hand; this one runs a real
 * `applyGraphqlPolicy` refusal of `@softistx/security` 5 through both
 * formatters, so a change to what the guard throws (its brand, its
 * non-enumerable fields) cannot pass here unnoticed.
 */
const REASON = 'Insufficient authorities';

const translate = (key: string) => key;

/**
 * The `graphql` `@softistx/security` resolves. In this workspace it is not this
 * package's copy (each tests against its own devDependency), and `mapSchema`
 * refuses a schema built by another copy, so the guarded schema is built and
 * run with that one. In an app both packages peer `graphql`, so they share the
 * one copy the app installs; this only affects the spec.
 */
const securityGraphql: typeof import('graphql') = await import(
	Bun.resolveSync(
		'graphql',
		dirname(
			Bun.resolveSync('@softistx/security/policy/graphql', import.meta.dir),
		),
	)
);

function schema() {
	const { GraphQLObjectType, GraphQLSchema, GraphQLString } = securityGraphql;
	return new GraphQLSchema({
		query: new GraphQLObjectType({
			name: 'Query',
			fields: { secret: { type: GraphQLString, resolve: () => 'secret' } },
		}),
	});
}

const RULES = {
	graphql: {
		Query: { secret: { authenticated: true, authorities: [['ADMIN']] } },
	},
};

/**
 * The error the formatters receive: the guard's real refusal, located at
 * `secret` by this package's `graphql`, as an execution with one copy does.
 */
async function refused(): Promise<GraphQLError> {
	// `as never`: the schema is of security's `graphql` copy, see above.
	const guarded = applyGraphqlPolicy(schema() as never, RULES, {
		getClaims: () => ({ sub: 'user-1', authorities: [] }),
	});
	const result = await securityGraphql.graphql({
		schema: guarded as never,
		source: '{ secret }',
	});
	const refusal = result.errors?.[0]?.originalError;
	if (!refusal) throw new Error('expected a refusal');
	return locatedError(refusal, null, ['secret']);
}

describe('a real @softistx/security refusal', () => {
	it('createMaskError: the key, FORBIDDEN, the reason in development only', async () => {
		const mask = createMaskError(translate as never);
		const error = await refused();

		const prod = mask(error, 'Unexpected error.', false) as GraphQLError;
		expect(prod.message).toBe('errors.forbidden');
		expect(prod.extensions['code']).toBe('FORBIDDEN');
		expect(prod.extensions).not.toHaveProperty('debugMessage');
		expect(prod.extensions).not.toHaveProperty('reason');
		expect(JSON.stringify(prod)).not.toContain(REASON);

		const dev = mask(error, 'Unexpected error.', true) as GraphQLError;
		expect(dev.message).toBe('errors.forbidden');
		expect(dev.extensions['code']).toBe('FORBIDDEN');
		expect(String(dev.extensions['debugMessage'])).toContain(REASON);
	});

	it('createFormatError: the key, FORBIDDEN, the reason in development only', async () => {
		const error = await refused();
		const formatted = error.toJSON();

		const prod = createFormatError(translate as never, true)(formatted, error);
		expect(prod.message).toBe('errors.forbidden');
		expect(prod.extensions?.['code']).toBe('FORBIDDEN');
		expect(prod.extensions).not.toHaveProperty('debugMessage');
		expect(prod.extensions).not.toHaveProperty('reason');
		expect(JSON.stringify(prod)).not.toContain(REASON);

		const dev = createFormatError(translate as never)(formatted, error);
		expect(dev.message).toBe('errors.forbidden');
		expect(dev.extensions?.['code']).toBe('FORBIDDEN');
		expect(String(dev.extensions?.['debugMessage'])).toContain(REASON);
	});
});

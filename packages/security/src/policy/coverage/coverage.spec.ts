import { describe, expect, it } from 'bun:test';
import { buildSchema } from 'graphql';
import { compilePolicy } from '../compile';
import { unnamedOperations } from '../rest/coverage';
import type { Rules } from '../rules.schema';
import { coverage } from './coverage';
import { graphqlOperations } from './graphql-operations';

const policy = (rules: Partial<Rules>) => compilePolicy(rules as Rules);

describe('coverage: REST', () => {
	const rules = policy({
		global: { basePath: '/api', unmatched: 'allow' },
		rest: {
			'/things': {
				GET: { authenticated: true },
				POST: { authenticated: true },
			},
			'/things/:id': {
				GET: { authenticated: true },
				DELETE: { authorities: [['ADMIN']] },
			},
			'/status': { GET: { public: true } },
			'/retired': { GET: { authenticated: true } },
		},
	});

	it('sorts operations into covered, public and uncovered, and names the stale rules', () => {
		const report = coverage(rules, [
			'GET /api/things',
			'POST /api/things',
			'GET /api/things/{id}',
			'GET /api/status',
			'PUT /api/things/{id}',
			'GET /api/other',
		]);
		expect(report).toEqual({
			covered: ['GET /api/things', 'POST /api/things', 'GET /api/things/{id}'],
			public: ['GET /api/status'],
			uncovered: ['PUT /api/things/{id}', 'GET /api/other'],
			stale: ['GET /api/retired', 'DELETE /api/things/:id'],
		});
	});

	it('reads `{id}` and `:id` alike and collapses duplicates', () => {
		const report = coverage(rules, [
			'GET /api/things/:id',
			'GET /api/things/{id}',
			'GET /api/things/:id',
		]);
		expect(report.covered).toEqual([
			'GET /api/things/:id',
			'GET /api/things/{id}',
		]);
	});

	it('does not let a literal rule cover a parametrised operation', () => {
		const literal = policy({
			rest: { '/users/me': { GET: { public: true } } },
		});
		const report = coverage(literal, ['GET /users/{id}']);
		expect(report.uncovered).toEqual(['GET /users/{id}']);
		expect(report.stale).toEqual(['GET /users/me']);
	});

	it('answers a HEAD operation with the GET rule, and keeps that rule from going stale', () => {
		const report = coverage(rules, ['HEAD /api/things']);
		expect(report.covered).toEqual(['HEAD /api/things']);
		expect(report.stale).not.toContain('GET /api/things');
	});

	it('reports a HEAD operation public only when every rule it faces is public', () => {
		const mixed = policy({
			rest: {
				'/a': { HEAD: { public: true }, GET: { authenticated: true } },
				'/b': { GET: { public: true } },
			},
		});
		const report = coverage(mixed, ['HEAD /a', 'HEAD /b']);
		expect(report.covered).toEqual(['HEAD /a']);
		expect(report.public).toEqual(['HEAD /b']);
	});

	it('judges no rule on an empty operation list', () => {
		expect(coverage(rules, []).stale).toEqual([]);
	});
});

describe('coverage: GraphQL', () => {
	const sdl = `
		type Query { me: String, users: String, health: String }
		type Mutation { rename: String }
		type Subscription { ticks: String }
		type User { email: String }
	`;
	const rules = policy({
		graphql: {
			Query: {
				me: { authenticated: true },
				health: { public: true },
				gone: { authenticated: true },
			},
			Mutation: { rename: { authenticated: true } },
			User: { email: { authenticated: true } },
		},
	});

	it('sorts root fields and names a rule on a root field that no longer exists', () => {
		expect(coverage(rules, graphqlOperations(sdl))).toEqual({
			covered: ['Query.me', 'Mutation.rename'],
			public: ['Query.health'],
			uncovered: ['Query.users', 'Subscription.ticks'],
			stale: ['Query.gone'],
		});
	});

	it('does not judge a rule on a non-root type', () => {
		expect(coverage(rules, graphqlOperations(sdl)).stale).not.toContain(
			'User.email',
		);
	});

	it('covers REST and GraphQL operations in one call', () => {
		const both = policy({
			rest: { '/things': { GET: { authenticated: true } } },
			graphql: { Query: { me: { public: true } } },
		});
		const report = coverage(both, ['GET /things', 'Query.me', 'Query.other']);
		expect(report).toEqual({
			covered: ['GET /things'],
			public: ['Query.me'],
			uncovered: ['Query.other'],
			stale: [],
		});
	});

	it('throws on an operation that is neither shape', () => {
		expect(() => coverage(rules, ['things'])).toThrow(
			'coverage: operation "things" is neither "METHOD /path" nor "Type.field"',
		);
	});
});

describe('coverage: transports are judged apart', () => {
	const both = policy({
		rest: { '/things': { GET: { authenticated: true } } },
		graphql: { Query: { me: { authenticated: true } } },
	});

	it('does not call REST rules stale for a GraphQL-only list', () => {
		expect(coverage(both, ['Query.me']).stale).toEqual([]);
	});

	it('does not call GraphQL rules stale for a REST-only list', () => {
		expect(coverage(both, ['GET /things']).stale).toEqual([]);
	});

	it('still judges the transport it was given', () => {
		expect(coverage(both, ['Query.other']).stale).toEqual(['Query.me']);
		expect(coverage(both, ['GET /other']).stale).toEqual(['GET /things']);
	});

	it('does not read an Object.prototype member as a covered root field', () => {
		expect(coverage(both, ['Query.constructor']).uncovered).toEqual([
			'Query.constructor',
		]);
	});
});

describe('coverage: HEAD mirrors evaluateRest', () => {
	const headOnly = (unmatched: 'allow' | 'deny') =>
		policy({
			global: { unmatched },
			rest: {
				'/h': { HEAD: { authenticated: true } },
				'/both': {
					HEAD: { authenticated: true },
					GET: { authenticated: true },
				},
			},
		});

	it('counts a HEAD-only rule as naming HEAD under allow', () => {
		expect(coverage(headOnly('allow'), ['HEAD /h']).covered).toEqual([
			'HEAD /h',
		]);
	});

	it('reports HEAD uncovered under deny when only a HEAD rule names it', () => {
		const report = coverage(headOnly('deny'), ['HEAD /h', 'HEAD /both']);
		expect(report.uncovered).toEqual(['HEAD /h']);
		expect(report.covered).toEqual(['HEAD /both']);
	});

	it('shares the logic with unnamedOperations', () => {
		expect(
			unnamedOperations(headOnly('deny'), [{ method: 'HEAD', path: '/h' }]),
		).toEqual([{ method: 'HEAD', path: '/h' }]);
		expect(
			unnamedOperations(headOnly('allow'), [{ method: 'HEAD', path: '/h' }]),
		).toEqual([]);
	});
});

describe('graphqlOperations', () => {
	const sdl = `
		directive @check(permit: String) on FIELD_DEFINITION
		type Query { me: User @check(permit: "view"), ping: String }
		type Mutation { rename(name: String!): User }
		type Subscription { changed: User }
		type User { id: ID!, email: String }
		extend type Query { extra: String }
	`;
	const expected = [
		'Query.me',
		'Query.ping',
		'Query.extra',
		'Mutation.rename',
		'Subscription.changed',
	];

	it('reads SDL text, extensions and unknown directives included', () => {
		expect(graphqlOperations(sdl)).toEqual(expected);
	});

	it('reads a built schema', () => {
		const schema = buildSchema(`
			type Query { me: User, ping: String, extra: String }
			type Mutation { rename(name: String!): User }
			type Subscription { changed: User }
			type User { id: ID!, email: String }
		`);
		expect(graphqlOperations(schema).sort()).toEqual([...expected].sort());
	});

	it('lists nothing for a root type the schema lacks', () => {
		expect(graphqlOperations('type Query { a: String }')).toEqual(['Query.a']);
	});

	it('follows a `schema { query: Root }` rename', () => {
		expect(
			graphqlOperations('schema { query: Root } type Root { a: String }'),
		).toEqual(['Root.a']);
	});
});

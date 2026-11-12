import { describe, expect, it } from 'bun:test';
import { compilePolicy } from './compile';
import { checkPermissions } from './evaluation.utils';
import { evaluateGraphql } from './graphql/evaluator';
import { evaluateRest } from './rest/evaluator';
import type { Rules } from './rules.schema';
import { RulesSchema } from './rules.schema';

const rule = (permissions: string[][]) => ({ permissions });

describe('checkPermissions — DNF over scope and the permissions claim', () => {
	it('passes when the rule has no permissions term', () => {
		expect(checkPermissions({}, { sub: 'u' })).toBe(true);
		expect(checkPermissions({ permissions: null }, { sub: 'u' })).toBe(true);
	});

	it('passes when ANY alternative holds in full', () => {
		const r = rule([['a', 'b'], ['c']]);
		expect(checkPermissions(r, { sub: 'u', scope: 'c' })).toBe(true);
		expect(checkPermissions(r, { sub: 'u', scope: 'a b' })).toBe(true);
	});

	it('fails when an alternative is only partly held', () => {
		const r = rule([
			['a', 'b'],
			['c', 'd'],
		]);
		expect(checkPermissions(r, { sub: 'u', scope: 'a c' })).toBe(false);
		expect(checkPermissions(r, { sub: 'u', scope: '' })).toBe(false);
		expect(checkPermissions(r, { sub: 'u' })).toBe(false);
	});

	it('with no permissions claim, scope alone decides', () => {
		expect(
			checkPermissions(rule([['a']]), { sub: 'u', scope: 'openid a' }),
		).toBe(true);
	});

	it('with a permissions claim, a permission must be in scope AND in the claim', () => {
		const r = rule([['a']]);
		expect(
			checkPermissions(r, { sub: 'u', scope: 'a', permissions: ['a'] }),
		).toBe(true);
		// in scope, narrowed away by the claim
		expect(
			checkPermissions(r, { sub: 'u', scope: 'a', permissions: ['b'] }),
		).toBe(false);
		// in the claim, never granted by the scope
		expect(
			checkPermissions(r, { sub: 'u', scope: 'b', permissions: ['a'] }),
		).toBe(false);
		// an empty claim is present: it holds nothing
		expect(checkPermissions(r, { sub: 'u', scope: 'a', permissions: [] })).toBe(
			false,
		);
	});

	it('does not read authorities or roles', () => {
		expect(
			checkPermissions(rule([['a']]), {
				sub: 'u',
				authorities: ['a'],
				roles: ['a'],
			}),
		).toBe(false);
	});

	it('fails closed on an empty list or an empty alternative', () => {
		expect(checkPermissions(rule([]), { sub: 'u', scope: 'a' })).toBe(false);
		expect(checkPermissions(rule([[]]), { sub: 'u', scope: 'a' })).toBe(false);
	});
});

describe('checkPermissions — a malformed permissions claim', () => {
	const r = rule([['a']]);
	it('holds nothing when the claim is a string', () => {
		const claims = { sub: 'u', scope: 'a', permissions: 'a' } as never;
		expect(checkPermissions(r, claims)).toBe(false);
	});
	it('holds nothing when the claim is an object', () => {
		const claims = { sub: 'u', scope: 'a', permissions: { a: true } } as never;
		expect(checkPermissions(r, claims)).toBe(false);
	});
	it('treats null as absent', () => {
		const claims = { sub: 'u', scope: 'a', permissions: null } as never;
		expect(checkPermissions(r, claims)).toBe(true);
	});
});

describe('RulesSchema — permissions term', () => {
	it('refuses an empty list and an empty alternative', () => {
		for (const permissions of [[], [[]]]) {
			expect(
				RulesSchema.safeParse({
					rest: { '/x': { GET: { permissions } } },
				}).success,
			).toBe(false);
		}
	});
});

const RULES: Rules = {
	rest: { '/docs': { GET: rule([['docs:read'], ['docs:admin', 'audit']]) } },
	graphql: { Query: { docs: rule([['docs:read'], ['docs:admin', 'audit']]) } },
} as Rules;

describe('permissions term — both evaluators', () => {
	const policy = compilePolicy(RULES);
	const cases: [string, Record<string, unknown>, 'ALLOW' | 'DENY'][] = [
		['one alternative', { sub: 'u', scope: 'docs:read' }, 'ALLOW'],
		['the other alternative', { sub: 'u', scope: 'docs:admin audit' }, 'ALLOW'],
		['half an alternative', { sub: 'u', scope: 'docs:admin' }, 'DENY'],
		[
			'narrowed by the claim',
			{ sub: 'u', scope: 'docs:read', permissions: [] },
			'DENY',
		],
	];

	for (const [name, claims, decision] of cases) {
		it(`REST and GraphQL agree: ${name} -> ${decision}`, async () => {
			const rest = await evaluateRest(policy, {
				type: 'rest',
				method: 'GET',
				path: '/docs',
				claims: claims as never,
			});
			const gql = await evaluateGraphql(policy, {
				type: 'graphql',
				operationType: 'Query',
				field: 'docs',
				claims: claims as never,
			});
			expect(rest.decision).toBe(decision);
			expect(gql.decision).toBe(decision);
		});
	}

	it('keeps the authentication floor ahead of the term', async () => {
		const result = await evaluateRest(policy, {
			type: 'rest',
			method: 'GET',
			path: '/docs',
			claims: {} as never,
		});
		expect(result.decision).toBe('UNAUTHENTICATED');
	});
});

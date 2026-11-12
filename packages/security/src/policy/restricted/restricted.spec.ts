import { describe, expect, it } from 'bun:test';
import { parseRules } from '../load-rules';
import { evaluateRest } from '../rest/evaluator';
import { RestrictedRulesError } from './restricted-check';
import { RestrictedRulesSchema } from './restricted-rules.schema';

const restricted = (raw: unknown) => parseRules(raw, { profile: 'restricted' });
const rest = (entry: unknown) => ({ rest: { '/x': { GET: entry } } });

function message(raw: unknown): string {
	try {
		restricted(raw);
	} catch (e) {
		expect(e).toBeInstanceOf(RestrictedRulesError);
		return (e as Error).message;
	}
	throw new Error('expected a refusal');
}

describe('restricted profile: refusals', () => {
	it.each([
		['expression', { expression: { value: 'true' } }],
		['authorities', { authorities: [['ADMIN']] }],
		['keto', { keto: [] }],
		['cors', { cors: { origins: [], methods: [], allowedHeaders: [] } }],
		['rateLimit', { rateLimit: { windowMs: 1, limit: 1 } }],
		['surprise', { surprise: true }],
	])('refuses rule term %s with its path', (term, entry) => {
		expect(message(rest(entry))).toContain(
			`Rule GET /x: \`${term}\` is not allowed in the restricted profile`,
		);
	});

	it('names the GraphQL field', () => {
		expect(
			message({ graphql: { Query: { me: { expression: { value: 'x' } } } } }),
		).toContain('Rule Query.me: `expression` is not allowed');
	});

	it.each(['providers', 'cors', 'rateLimit'])('refuses global.%s', (key) => {
		expect(message({ global: { [key]: [] } })).toContain(
			`global.${key} is not allowed in the restricted profile`,
		);
	});

	it('refuses unknown top-level sections', () => {
		expect(message({ extra: {} })).toContain('Section `extra` is not allowed');
	});

	it('refuses an explicit unmatched: allow', () => {
		expect(message({ global: { unmatched: 'allow' } })).toContain(
			'global.unmatched',
		);
	});

	it('reports every refusal at once', () => {
		const m = message({
			global: { cors: {} },
			rest: {
				'/a': { GET: { expression: { value: 'x' } }, POST: { keto: [] } },
			},
		});
		expect(m.split('\n')).toHaveLength(3);
	});

	it('the schema itself is strict', () => {
		expect(
			RestrictedRulesSchema.safeParse(rest({ expression: { value: 'x' } }))
				.success,
		).toBe(false);
	});
});

describe('restricted profile: accepted', () => {
	it('accepts public, authenticated, permissions and relations', async () => {
		const policy = restricted({
			global: { basePath: '/api' },
			rest: {
				'/open': { GET: { public: true } },
				'/me': { GET: { authenticated: true } },
				'/p': { GET: { permissions: [['a:read']] } },
				'/r': {
					GET: {
						relations: [
							{
								require: [[{ namespace: 'Doc', relation: 'view' }]],
								onDeny: 'FORBIDDEN',
								message: 'errors.x',
							},
						],
					},
				},
			},
			graphql: { Query: { me: { authenticated: true } } },
		});
		const open = await evaluateRest(policy, {
			type: 'rest',
			method: 'GET',
			path: '/api/open',
			claims: { sub: '' },
		});
		expect(open.decision).toBe('ALLOW');
	});

	it('forces unmatched to deny when absent and when stated', async () => {
		for (const raw of [{}, { global: { unmatched: 'deny' } }]) {
			const policy = restricted(raw);
			const r = await evaluateRest(policy, {
				type: 'rest',
				method: 'GET',
				path: '/nope',
				claims: { sub: '' },
			});
			expect(r.decision).not.toBe('ALLOW');
		}
	});

	it('leaves the default profile unchanged', async () => {
		const policy = parseRules({
			rest: { '/x': { GET: { expression: { value: 'true' } } } },
		});
		const r = await evaluateRest(policy, {
			type: 'rest',
			method: 'GET',
			path: '/nope',
			claims: { sub: '' },
		});
		expect(r.decision).toBe('NOT_APPLICABLE');
	});
});

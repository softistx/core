import { describe, expect, it } from 'bun:test';
import { compilePolicy } from './compile';
import { evaluateGraphql } from './graphql/evaluator';
import type {
	PermissionEvaluator,
	RelationChecker,
	RelationQuery,
} from './permissions.types';
import { evaluateRest } from './rest/evaluator';
import type { Rules } from './rules.schema';
import { RulesSchema } from './rules.schema';

/** A checker answering from a grant list and recording each call's queries. */
function recordingChecker(grants: string[]) {
	const calls: string[][] = [];
	const tuple = (q: RelationQuery) =>
		`${q.namespace}:${q.object}#${q.relation}@${q.subject}`;
	const checkRelations: RelationChecker = async (queries) => {
		calls.push(queries.map(tuple));
		return queries.map((q) => grants.includes(tuple(q)));
	};
	return { calls, checkRelations };
}

const never: PermissionEvaluator = async () => {
	throw new Error('the legacy evaluator must not be used');
};

const term = (relation: string, id = 'param.id') => ({
	namespace: 'Bookmark',
	relation,
	id,
});
const ketoTerm = (permit: string, id = 'param.id') => ({
	namespace: 'Bookmark',
	permit,
	id,
});

/** The 404-then-403 ladder with an OR in its first rung. */
const asRelations = (): Rules =>
	RulesSchema.parse({
		rest: {
			'/bookmarks/:id': {
				GET: {
					relations: [
						{ require: [[term('owner')], [term('view'), term('open')]] },
						{ require: [[term('edit')]], onDeny: 'FORBIDDEN', message: 'k.no' },
					],
				},
			},
		},
	});
const asKeto = (): Rules =>
	RulesSchema.parse({
		rest: {
			'/bookmarks/:id': {
				GET: {
					keto: [
						{
							permissions: [
								[ketoTerm('owner')],
								[ketoTerm('view'), ketoTerm('open')],
							],
						},
						{
							permissions: [[ketoTerm('edit')]],
							onDeny: 'FORBIDDEN',
							message: 'k.no',
						},
					],
				},
			},
		},
	});

const GRANTS: string[][] = [
	[],
	['Bookmark:b1#owner@idn-7', 'Bookmark:b1#edit@idn-7'],
	['Bookmark:b1#view@idn-7', 'Bookmark:b1#open@idn-7'],
	['Bookmark:b1#view@idn-7'],
	[
		'Bookmark:b1#view@idn-7',
		'Bookmark:b1#open@idn-7',
		'Bookmark:b1#edit@idn-7',
	],
];

async function decide(rules: Rules, grants: string[]) {
	const { checkRelations } = recordingChecker(grants);
	return evaluateRest(
		compilePolicy(rules),
		{
			type: 'rest',
			method: 'GET',
			path: '/bookmarks/b1',
			claims: { sub: 'idn-7' },
		},
		{ checkRelations, subject: 'idn-7' },
	);
}

describe('relations term and the keto alias', () => {
	for (const grants of GRANTS) {
		it(`decide identically for grants [${grants.join(', ')}]`, async () => {
			const viaRelations = await decide(asRelations(), grants);
			const viaKeto = await decide(asKeto(), grants);
			expect(viaKeto.decision).toBe(viaRelations.decision);
			expect(viaKeto.denial).toBe(viaRelations.denial);
			expect(viaKeto.message).toBe(viaRelations.message);
		});
	}

	it('answers the ladder: stranger 404, viewer 403, owner through', async () => {
		expect((await decide(asRelations(), [])).denial).toBe('NOT_FOUND');
		const viewer = await decide(asRelations(), GRANTS[3] ?? []);
		expect(viewer.denial).toBe('NOT_FOUND'); // view without open is not enough
		const reader = await decide(asRelations(), GRANTS[2] ?? []);
		expect(reader.denial).toBe('FORBIDDEN');
		expect(reader.message).toBe('k.no');
		expect((await decide(asRelations(), GRANTS[1] ?? [])).decision).toBe(
			'ALLOW',
		);
	});

	it('keeps the legacy evaluator for keto when one is supplied', async () => {
		const result = await evaluateRest(
			compilePolicy(asKeto()),
			{
				type: 'rest',
				method: 'GET',
				path: '/bookmarks/b1',
				claims: { sub: 'idn-7' },
			},
			{
				evaluatePermissions: async () => true,
				checkRelations: recordingChecker([]).checkRelations,
				subject: 'idn-7',
			},
		);
		expect(result.decision).toBe('ALLOW');
	});
});

describe('batching — one checker call per rung', () => {
	it('sends every alternative and member of a rung in one call', async () => {
		const { calls, checkRelations } = recordingChecker([
			'Bookmark:b1#owner@idn-7',
			'Bookmark:b1#edit@idn-7',
		]);
		const result = await evaluateRest(
			compilePolicy(asRelations()),
			{
				type: 'rest',
				method: 'GET',
				path: '/bookmarks/b1',
				claims: { sub: 'idn-7' },
			},
			{ checkRelations, subject: 'idn-7', evaluatePermissions: never },
		);
		expect(result.decision).toBe('ALLOW');
		expect(calls).toEqual([
			[
				'Bookmark:b1#owner@idn-7',
				'Bookmark:b1#view@idn-7',
				'Bookmark:b1#open@idn-7',
			],
			['Bookmark:b1#edit@idn-7'],
		]);
	});

	it('stops at the first failing rung', async () => {
		const { calls, checkRelations } = recordingChecker([]);
		await evaluateRest(
			compilePolicy(asRelations()),
			{
				type: 'rest',
				method: 'GET',
				path: '/bookmarks/b1',
				claims: { sub: 'idn-7' },
			},
			{ checkRelations, subject: 'idn-7' },
		);
		expect(calls).toHaveLength(1);
	});

	it('expands a list id into one query per element, still one call', async () => {
		const { calls, checkRelations } = recordingChecker([
			'Note:a#view@idn-7',
			'Note:b#view@idn-7',
		]);
		const policy = compilePolicy(
			RulesSchema.parse({
				graphql: {
					Mutation: {
						archive: {
							relations: [
								{
									require: [
										[{ namespace: 'Note', relation: 'view', id: 'args.ids' }],
									],
								},
							],
						},
					},
				},
			}),
		);
		const result = await evaluateGraphql(
			policy,
			{
				type: 'graphql',
				operationType: 'Mutation',
				field: 'archive',
				claims: { sub: 'idn-7' },
				args: { ids: ['a', 'b'] },
			},
			{ checkRelations, subject: 'idn-7' },
		);
		expect(result.decision).toBe('ALLOW');
		expect(calls).toEqual([['Note:a#view@idn-7', 'Note:b#view@idn-7']]);
	});

	it('throws when the checker answers the wrong number of queries', async () => {
		await expect(
			evaluateRest(
				compilePolicy(asRelations()),
				{
					type: 'rest',
					method: 'GET',
					path: '/bookmarks/b1',
					claims: { sub: 'idn-7' },
				},
				{ checkRelations: async () => [true], subject: 'idn-7' },
			),
		).rejects.toThrow(/one boolean per query/);
	});
});

describe('relations term — wiring errors', () => {
	const input = {
		type: 'rest' as const,
		method: 'GET',
		path: '/bookmarks/b1',
		claims: { sub: 'idn-7' },
	};

	it('throws, rather than allowing, without a relation checker', async () => {
		await expect(
			evaluateRest(compilePolicy(asRelations()), input),
		).rejects.toThrow(/no relation checker was supplied/);
	});

	it('answers UNAUTHENTICATED without a subject', async () => {
		const result = await evaluateRest(compilePolicy(asRelations()), input, {
			checkRelations: recordingChecker([]).checkRelations,
		});
		expect(result.decision).toBe('UNAUTHENTICATED');
	});

	it('refuses `public` together with `relations`', () => {
		expect(() =>
			compilePolicy(
				RulesSchema.parse({
					rest: {
						'/x': {
							GET: { public: true, relations: [{ require: [[term('view')]] }] },
						},
					},
				}),
			),
		).toThrow(/contradictory/);
	});

	it("refuses the other transport's id grammar", () => {
		expect(
			RulesSchema.safeParse({
				graphql: {
					Query: { n: { relations: [{ require: [[term('view')]] }] } },
				},
			}).success,
		).toBe(false);
	});

	it('runs after authorities and permissions, so a local refusal asks nothing', async () => {
		const { calls, checkRelations } = recordingChecker([]);
		const result = await evaluateRest(
			compilePolicy(
				RulesSchema.parse({
					rest: {
						'/bookmarks/:id': {
							GET: {
								permissions: [['bookmarks:read']],
								relations: [{ require: [[term('view')]] }],
							},
						},
					},
				}),
			),
			input,
			{ checkRelations, subject: 'idn-7' },
		);
		expect(result.decision).toBe('DENY');
		expect(result.denial).toBeUndefined();
		expect(calls).toHaveLength(0);
	});
});

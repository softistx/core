import { describe, expect, it } from 'bun:test';
import { bindOryRelations } from '../integrations/ory-relations';
import { compilePolicy } from './compile';
import { evaluateRest } from './rest/evaluator';
import { RulesSchema } from './rules.schema';

/**
 * `relations` must reach the decisions `keto` reaches, through the real
 * `evaluateRequirement` of `@nxgt/ory-sdk`: same ALLOW / DENY, and a throw
 * exactly where the sequential walk throws. The batching only changes how
 * many round trips it costs.
 */
type Alt = { id: string; relation: string }[][];

const T = (relation: string, id: string) => ({
	namespace: 'Bookmark',
	relation,
	id,
});

function decide(
	mode: 'keto' | 'relations',
	alternatives: Alt,
	grants: string[],
	body: unknown,
) {
	const terms = alternatives.map((group) =>
		group.map((t) =>
			mode === 'keto'
				? { namespace: 'Bookmark', permit: t.relation, id: t.id }
				: T(t.relation, t.id),
		),
	);
	const rules = RulesSchema.parse({
		rest: {
			'/bookmarks/:id': {
				POST:
					mode === 'keto'
						? { keto: [{ permissions: terms }] }
						: { relations: [{ require: terms }] },
			},
		},
	});
	const check = async (p: {
		namespace: string;
		object: string;
		relation: string;
	}) => grants.includes(`${p.namespace}:${p.object}#${p.relation}`);
	return evaluateRest(
		compilePolicy(rules),
		{
			type: 'rest',
			method: 'POST',
			path: '/bookmarks/b1',
			claims: { sub: 'idn-7' },
			req: { body },
		},
		bindOryRelations(check, 'idn-7'),
	).then(
		(r) => r.decision as string,
		(e: Error) => `throws:${e.message.includes('no object id')}`,
	);
}

const ownerOrFolder: Alt = [
	[{ relation: 'owner', id: 'param.id' }],
	[{ relation: 'edit', id: 'json.folderId' }],
];

const cases: [string, Alt, string[], unknown][] = [
	[
		'a later alternative with a missing path, after an earlier pass',
		[
			[{ relation: 'owner', id: 'param.id' }],
			[{ relation: 'edit', id: 'json.folderId' }],
		],
		['Bookmark:b1#owner'],
		{},
	],
	[
		'a false first term, then an unresolvable one in the same alternative',
		[
			[
				{ relation: 'owner', id: 'param.id' },
				{ relation: 'edit', id: 'json.folderId' },
			],
		],
		[],
		{},
	],
	[
		'an earlier alternative fails, the later one has a missing path',
		[
			[{ relation: 'owner', id: 'param.id' }],
			[{ relation: 'edit', id: 'json.folderId' }],
		],
		[],
		{},
	],
	[
		'a later alternative that resolves and passes',
		[
			[{ relation: 'owner', id: 'param.id' }],
			[{ relation: 'edit', id: 'json.folderId' }],
		],
		['Bookmark:f1#edit'],
		{ folderId: 'f1' },
	],
	[
		'every term holds in one alternative',
		[
			[
				{ relation: 'view', id: 'param.id' },
				{ relation: 'open', id: 'json.ids' },
			],
		],
		['Bookmark:b1#view', 'Bookmark:a#open', 'Bookmark:b#open'],
		{ ids: ['a', 'b'] },
	],
	[
		'one id of a list is refused',
		[[{ relation: 'open', id: 'json.ids' }]],
		['Bookmark:a#open'],
		{ ids: ['a', 'b'] },
	],
];

describe('relations decides exactly as keto, through evaluateRequirement', () => {
	for (const [name, alternatives, grants, body] of cases) {
		it(name, async () => {
			const keto = await decide('keto', alternatives, grants, body);
			const relations = await decide('relations', alternatives, grants, body);
			expect(relations).toBe(keto);
		});
	}

	it('allows the owner despite an empty body, as keto does', async () => {
		const grants = ['Bookmark:b1#owner'];
		expect(await decide('keto', ownerOrFolder, grants, {})).toBe('ALLOW');
		expect(await decide('relations', ownerOrFolder, grants, {})).toBe('ALLOW');
	});

	it('throws on the unresolvable term when the walk reaches it', async () => {
		expect(await decide('relations', ownerOrFolder, [], {})).toBe(
			'throws:true',
		);
		expect(await decide('keto', ownerOrFolder, [], {})).toBe('throws:true');
	});
});

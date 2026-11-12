import { describe, expect, it } from 'bun:test';
import type { Permission, Subject } from '@nxgt/ory-sdk';
import {
	GraphQLID,
	GraphQLNonNull,
	GraphQLObjectType,
	GraphQLSchema,
	GraphQLString,
	graphql,
} from 'graphql';
import type { PolicyClaims } from '../../policy';
import { applyGraphqlPolicy } from '../../policy/graphql';
import { ketoPermissions } from './keto';
import { oryRelations } from './ory';

function recordingCheck(grants: string[]) {
	const asked: string[] = [];
	const ketoChecks = async (permission: Permission, subject: Subject) => {
		const tuple = `${permission.namespace}:${permission.object}#${permission.relation}@${String(subject)}`;
		asked.push(tuple);
		return grants.includes(tuple);
	};
	return { asked, ketoChecks };
}

const queryType = new GraphQLObjectType({
	name: 'Query',
	fields: {
		note: {
			type: GraphQLString,
			args: { id: { type: new GraphQLNonNull(GraphQLID) } },
			resolve: (_, { id }) => `body of ${id}`,
		},
		plain: { type: GraphQLString, resolve: () => 'plain' },
	},
});

const rules = {
	graphql: {
		Query: {
			note: {
				relations: [
					{
						require: [
							[{ namespace: 'Note', relation: 'owner', id: 'args.id' }],
							[{ namespace: 'Note', relation: 'view', id: 'args.id' }],
						],
					},
				],
			},
			plain: { authenticated: true },
		},
	},
};

const policed = applyGraphqlPolicy(
	new GraphQLSchema({ query: queryType }),
	rules,
	{
		getClaims: (ctx) =>
			((ctx as { claims?: PolicyClaims }).claims ?? {}) as PolicyClaims,
		permissions: oryRelations(),
	},
);

const context = (
	ketoChecks?: ReturnType<typeof recordingCheck>['ketoChecks'],
) => ({
	claims: { sub: 'idn-7' },
	ory: { subject: 'idn-7' as Subject },
	...(ketoChecks ? { ketoChecks } : {}),
});

describe('oryRelations (GraphQL)', () => {
	it('is what ketoPermissions is', () => {
		expect(ketoPermissions).toBe(oryRelations);
	});

	it('allows when an alternative holds, asking every alternative of the rung', async () => {
		const { asked, ketoChecks } = recordingCheck(['Note:n1#view@idn-7']);
		const result = await graphql({
			schema: policed,
			source: '{ note(id: "n1") }',
			contextValue: context(ketoChecks),
		});
		expect(result.errors).toBeUndefined();
		expect(result.data).toEqual({ note: 'body of n1' });
		expect(asked).toEqual(['Note:n1#owner@idn-7', 'Note:n1#view@idn-7']);
	});

	it('refuses when no alternative holds', async () => {
		const { ketoChecks } = recordingCheck([]);
		const result = await graphql({
			schema: policed,
			source: '{ note(id: "n1") }',
			contextValue: context(ketoChecks),
		});
		expect(result.data).toEqual({ note: null });
		expect(result.errors).toHaveLength(1);
	});

	it('fails with the wiring error without the loader', async () => {
		const result = await graphql({
			schema: policed,
			source: '{ note(id: "n1") }',
			contextValue: context(),
		});
		expect(result.errors?.[0]?.message).toContain(
			'useKetoChecks(ory) is not registered on this server',
		);
	});

	it('never calls the provider for a rule with neither keto nor relations', async () => {
		const result = await graphql({
			schema: policed,
			source: '{ plain }',
			contextValue: context(),
		});
		expect(result.errors).toBeUndefined();
		expect(result.data).toEqual({ plain: 'plain' });
	});
});

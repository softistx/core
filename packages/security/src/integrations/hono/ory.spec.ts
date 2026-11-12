import { describe, expect, it } from 'bun:test';
import type { Permission, Subject } from '@nxgt/ory-sdk';
import { USER_HEADERS } from '@softistx/shared/models';
import { CustomException } from '@softistx/shared-exceptions';
import { Hono } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { ketoPermissions } from './keto';
import { oryRelations } from './ory';
import { policyGuard } from './policy-guard';

function appWith(rules: unknown, grants: string[]) {
	const asked: string[] = [];
	const check = async (permission: Permission, subject: Subject) => {
		const tuple = `${permission.namespace}:${permission.object}#${permission.relation}@${subject}`;
		asked.push(tuple);
		return grants.includes(tuple);
	};
	const app = new Hono();
	app.onError((err, c) =>
		err instanceof CustomException
			? c.json({ message: err.message }, err.code as ContentfulStatusCode)
			: c.json({ error: err.message }, 500),
	);
	app.use('*', async (c, next) => {
		c.set('ory' as never, { subject: 'idn-7' } as never);
		c.set(USER_HEADERS.CLAIMS as never, { sub: 'idn-7' } as never);
		c.set('ketoChecks' as never, check as never);
		await next();
	});
	app.use('/api/*', policyGuard(rules, { permissions: oryRelations() }));
	app.all('/api/*', (c) => c.json({ ok: true }));
	return { app, asked };
}

const rules = {
	rest: {
		'/api/bookmarks/:id': {
			GET: {
				relations: [
					{
						require: [
							[{ namespace: 'Bookmark', relation: 'owner', id: 'param.id' }],
							[{ namespace: 'Bookmark', relation: 'view', id: 'param.id' }],
						],
					},
				],
			},
		},
	},
};

describe('oryRelations (Hono)', () => {
	it('is what ketoPermissions is', () => {
		expect(ketoPermissions).toBe(oryRelations);
	});

	it('allows when an alternative holds, asking every alternative of the rung', async () => {
		const { app, asked } = appWith(rules, ['Bookmark:b1#view@idn-7']);
		const res = await app.request('/api/bookmarks/b1');
		expect(res.status).toBe(200);
		expect(asked).toEqual([
			'Bookmark:b1#owner@idn-7',
			'Bookmark:b1#view@idn-7',
		]);
	});

	it('answers 404 when no alternative holds', async () => {
		const { app } = appWith(rules, []);
		expect((await app.request('/api/bookmarks/b1')).status).toBe(404);
	});

	it('reads a `json.` path out of the body', async () => {
		const jsonRules = {
			rest: {
				'/api/bookmarks': {
					POST: {
						relations: [
							{
								require: [
									[
										{
											namespace: 'Folder',
											relation: 'edit',
											id: 'json.folderId',
										},
									],
								],
							},
						],
					},
				},
			},
		};
		const { app, asked } = appWith(jsonRules, ['Folder:f1#edit@idn-7']);
		const post = (body: unknown) =>
			app.request('/api/bookmarks', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(body),
			});
		expect((await post({ folderId: 'f1' })).status).toBe(200);
		expect(asked).toEqual(['Folder:f1#edit@idn-7']);
		expect((await post({ folderId: 'f2' })).status).toBe(404);
	});

	it('never calls the provider for a rule with neither keto nor relations', async () => {
		let called = 0;
		const app = new Hono();
		app.use('*', async (c, next) => {
			c.set(USER_HEADERS.CLAIMS as never, { sub: 'idn-7' } as never);
			await next();
		});
		app.use(
			'/api/*',
			policyGuard(
				{ rest: { '/api/plain': { GET: { authenticated: true } } } },
				{
					permissions: () => {
						called++;
						throw new Error('must not be called');
					},
				},
			),
		);
		app.all('/api/*', (c) => c.json({ ok: true }));
		expect((await app.request('/api/plain')).status).toBe(200);
		expect(called).toBe(0);
	});
});

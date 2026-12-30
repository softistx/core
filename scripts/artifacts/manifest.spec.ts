import { describe, expect, test } from 'bun:test';
import { accessProblems, manifestShapeProblems } from './manifest';

describe('manifestShapeProblems', () => {
	const mongo = { name: '@softistx/shared-mongo', version: '1.1.0' };
	const hono = (dependencies: Record<string, string>) => ({
		name: '@softistx/shared-hono',
		version: '1.0.2',
		dependencies,
	});

	test('accepts a caret range on a sibling that includes it', () => {
		expect(
			manifestShapeProblems([
				mongo,
				hono({ '@softistx/shared-mongo': '^1.0.0' }),
			]),
		).toEqual([]);
	});

	test('refuses an exact pin on a sibling: two copies, OverwriteModelError', () => {
		expect(
			manifestShapeProblems([
				mongo,
				hono({ '@softistx/shared-mongo': '1.1.0' }),
			]),
		).toEqual([expect.stringContaining('pins a sibling exactly')]);
	});

	test('refuses a workspace: left in a field a consumer installs, and not in devDependencies', () => {
		expect(
			manifestShapeProblems([
				{
					name: '@softistx/shared-mongo',
					dependencies: { a: 'workspace:^' },
					devDependencies: { b: 'workspace:*' },
				},
			]),
		).toEqual([expect.stringContaining('dependencies.a = workspace:^')]);
	});

	test('refuses a package that lists itself', () => {
		expect(
			manifestShapeProblems([
				{ ...mongo, dependencies: { '@softistx/shared-mongo': '.' } },
			]),
		).toEqual([expect.stringContaining('lists itself')]);
	});

	test('refuses link: and file: where a consumer installs, and not in devDependencies', () => {
		expect(
			manifestShapeProblems([
				{
					name: '@softistx/shared-mongo',
					dependencies: { a: 'link:../a' },
					optionalDependencies: { b: 'file:../b' },
					devDependencies: { c: 'link:../c' },
				},
			]),
		).toEqual([
			'@softistx/shared-mongo: dependencies.a = link:../a',
			'@softistx/shared-mongo: optionalDependencies.b = file:../b',
		]);
	});
});

describe('accessProblems', () => {
	const ok = {
		registry: 'https://registry.npmjs.org',
		access: 'restricted',
	};

	test('accepts the npmjs, restricted pair', () => {
		expect(
			accessProblems({ name: '@softistx/shared', publishConfig: ok }),
		).toEqual([]);
	});

	test('accepts a package published as public', () => {
		expect(
			accessProblems({
				name: '@softistx/i18n-vue',
				publishConfig: { ...ok, access: 'public' },
			}),
		).toEqual([]);
	});

	test('refuses an unknown access', () => {
		expect(
			accessProblems({
				name: '@softistx/shared',
				publishConfig: { ...ok, access: 'other' },
			}),
		).toHaveLength(1);
	});

	test('refuses npm.softistx.com and GitHub Packages', () => {
		for (const registry of [
			'https://npm.softistx.com',
			'https://npm.pkg.github.com',
		]) {
			expect(
				accessProblems({
					name: '@softistx/shared',
					publishConfig: { ...ok, registry },
				}),
			).toHaveLength(1);
		}
	});

	test('refuses a package with no publishConfig', () => {
		expect(accessProblems({ name: '@softistx/shared' })).toEqual([
			'@softistx/shared: publishConfig must be { registry: "https://registry.npmjs.org", access: "restricted" | "public" }; every package is published to npmjs only',
		]);
	});

	test('refuses a private package', () => {
		expect(
			accessProblems({
				name: '@softistx/shared',
				publishConfig: ok,
				private: true,
			}),
		).toHaveLength(1);
	});
});

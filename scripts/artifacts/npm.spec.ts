import { describe, expect, test } from 'bun:test';
import { npmDependencyProblems } from './npm';

describe('npmDependencyProblems', () => {
	const security = (extra: Record<string, unknown>) => ({
		name: '@softistx/security',
		nxgt: { npm: true },
		dependencies: { zod: '^4.4.3' },
		peerDependencies: { hono: '^4.13.4' },
		...extra,
	});

	test('accepts an npm package whose dependencies are all on npm', () => {
		expect(npmDependencyProblems(security({}))).toEqual([]);
	});

	test('refuses an @softistx/* dependency', () => {
		expect(
			npmDependencyProblems(
				security({ dependencies: { '@softistx/shared': '^1.0.0' } }),
			),
		).toEqual([
			expect.stringContaining(
				'dependencies.@softistx/shared is on GitHub Packages',
			),
		]);
	});

	test('refuses an @softistx/* peer, optional or not', () => {
		expect(
			npmDependencyProblems(
				security({
					peerDependencies: { '@softistx/i18n': '^1.0.0' },
					peerDependenciesMeta: { '@softistx/i18n': { optional: true } },
				}),
			),
		).toEqual([expect.stringContaining('peerDependencies.@softistx/i18n')]);
	});

	test('ignores devDependencies, which a consumer never installs', () => {
		expect(
			npmDependencyProblems(
				security({ devDependencies: { '@softistx/shared': '^1.0.0' } }),
			),
		).toEqual([]);
	});

	test('leaves a package that does not opt in alone', () => {
		expect(
			npmDependencyProblems({
				name: '@softistx/shared-graphql',
				dependencies: { '@softistx/security': '^5.0.0' },
			}),
		).toEqual([]);
	});
});

import { describe, expect, it } from 'bun:test';
import manifest from '../package.json';

/**
 * 5.0 depends on no `@softistx/*` package: an app installs it from GitHub
 * Packages with nothing else of this workspace, and the error handlers
 * recognise its refusals by their brand rather than by a shared class.
 */
type Deps = Record<string, string>;

function fieldsOf(field: string): Deps {
	return (manifest as unknown as Record<string, Deps | undefined>)[field] ?? {};
}

describe('package.json', () => {
	const fields = [
		'dependencies',
		'peerDependencies',
		'devDependencies',
	] as const;
	for (const field of fields) {
		it(`names no @softistx/ package in ${field}`, () => {
			const names = Object.keys(fieldsOf(field));
			expect(names.filter((name) => name.startsWith('@softistx/'))).toEqual([]);
		});
	}

	it('opts in to no npm publish: @softistx stays on GitHub Packages', () => {
		expect((manifest as { nxgt?: { npm?: boolean } }).nxgt?.npm).toBeFalsy();
	});

	it('peers hono, and installs it for its own specs only', () => {
		expect(manifest.peerDependencies.hono).toBeDefined();
		expect(manifest.devDependencies.hono).toBe(manifest.peerDependencies.hono);
		expect('hono' in fieldsOf('dependencies')).toBe(false);
		expect(manifest.peerDependenciesMeta.hono.optional).toBe(true);
	});
});

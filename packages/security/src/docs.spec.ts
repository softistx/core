import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * 5.0 depends on no `@softistx/shared*` package and peers `@nxgt/ory-sdk`, so
 * the package page, the guides and the release notes must not send a consumer to
 * a package it does not install. The migration guide words what was removed
 * without naming it, so no line needs an exception.
 */
/** @softistx/security is published to npm.softistx.com only: no install line may point at npmjs. */
const NPMJS = [/\bnpm i\s/, /npmjs\.(org|com)/];
const STALE = [
	'@softistx/shared',
	'shared-hono',
	'shared-graphql',
	'shared-exceptions',
	'shared-logging',
	'stx-sdk',
];

const packageDir = join(import.meta.dir, '..');
const repoDir = join(packageDir, '..', '..');

function markdownUnder(dir: string): string[] {
	return readdirSync(dir, { recursive: true, encoding: 'utf8' })
		.filter((name) => name.endsWith('.md'))
		.map((name) => join(dir, name));
}

/** The changesets whose frontmatter releases this package. */
function securityChangesets(): string[] {
	const dir = join(repoDir, '.changeset');
	return readdirSync(dir)
		.filter((name) => name.endsWith('.md'))
		.map((name) => join(dir, name))
		.filter((path) => {
			const frontmatter = readFileSync(path, 'utf8').split('---')[1] ?? '';
			return /['"]@softistx\/security['"]\s*:/.test(frontmatter);
		});
}

function staleLines(path: string): string[] {
	return readFileSync(path, 'utf8')
		.split('\n')
		.flatMap((line, index) =>
			STALE.filter((term) => line.includes(term)).map(
				(term) => `${relative(repoDir, path)}:${index + 1}: ${term}`,
			),
		);
}

describe('docs', () => {
	const files = [
		join(packageDir, 'README.md'),
		...markdownUnder(join(packageDir, 'docs')),
		...securityChangesets(),
	];

	// No `.changeset` file naming this package is a pass: `changeset version`
	// consumes them, and the Version PR must stay green.
	it('finds the files it checks', () => {
		expect(files.some((path) => path.endsWith('migrating-to-5.md'))).toBe(true);
	});

	it('names no removed shared package and no stx-sdk', () => {
		expect(files.flatMap(staleLines)).toEqual([]);
	});

	it('installs from npm.softistx.com only, never from npmjs', () => {
		const hits = files.flatMap((path) =>
			readFileSync(path, 'utf8')
				.split('\n')
				.filter((line) => NPMJS.some((re) => re.test(line)))
				.map((line) => `${relative(repoDir, path)}: ${line.trim()}`),
		);
		expect(hits).toEqual([]);
	});
});

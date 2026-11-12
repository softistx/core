import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

/**
 * `@softistx/security/policy/coverage` runs in a browser or an edge runtime, so
 * nothing it imports may reach for Bun. Checked on the source graph, which is
 * what the build compiles: every relative import is followed from the
 * subpath's entry, every file read, and every bare import named.
 */
const ENTRY = resolve(import.meta.dir, 'index.ts');
const ALLOWED_PACKAGES = new Set(['graphql', 'path-to-regexp', 'zod']);
const IMPORT = /(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g;
/** `import type { … } from '…'` is erased by the build; it pulls in no runtime code. */
const TYPE_IMPORT = /import\s+type\s[^;]*?from\s*['"][^'"]+['"];?/g;

const runtimeImports = (text: string) =>
	[...text.replace(TYPE_IMPORT, '').matchAll(IMPORT)].map(([, s]) => s ?? '');

function walk(file: string, seen = new Map<string, string>()) {
	if (seen.has(file)) return seen;
	const text = readFileSync(file, 'utf8');
	seen.set(file, text);
	for (const specifier of runtimeImports(text)) {
		if (!specifier.startsWith('.')) continue;
		const base = resolve(dirname(file), specifier);
		const target = [`${base}.ts`, join(base, 'index.ts')].find(existsSync);
		if (target) walk(target, seen);
	}
	return seen;
}

describe('the ./policy/coverage subpath', () => {
	const graph = walk(ENTRY);

	it('reaches its own modules and the REST matchers', () => {
		const names = [...graph.keys()].map((file) =>
			file.split('/').slice(-2).join('/'),
		);
		expect(names).toContain('coverage/coverage.ts');
		expect(names).toContain('rest/routes.ts');
	});

	it('imports nothing from Bun, and touches no Bun global', () => {
		for (const [file, text] of graph) {
			expect(text, file).not.toMatch(/['"]bun(:[a-z]+)?['"]/);
			expect(text, file).not.toMatch(/\bBun\./);
		}
	});

	it('imports no file reader, no YAML loader and no framework', () => {
		const bare = new Set<string>();
		for (const [file, text] of graph) {
			for (const specifier of runtimeImports(text)) {
				if (specifier.startsWith('.')) continue;
				bare.add(specifier);
				expect(file).not.toMatch(/load-rules/);
			}
		}
		for (const specifier of bare) {
			expect(ALLOWED_PACKAGES.has(specifier), specifier).toBe(true);
		}
	});
});

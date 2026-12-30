/**
 * The plugin under plugins/core: a valid manifest (no version), a skill and an
 * agent that name themselves, and the committed package index equal to what
 * the generator answers now.
 */

import { describe, expect, test } from 'bun:test';
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
	buildIndex,
	INDEX_PATH,
	isIndexCurrent,
	isIndexed,
	packageFolders,
} from './plugin-index';

const ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

/** The `key: value` pairs of a frontmatter (a folded `>-` value joined). */
const frontmatter = (path: string): Record<string, string> => {
	const match = /^---\n([\s\S]*?)\n---\n/.exec(read(path));
	expect(match, `${path} has no frontmatter`).not.toBeNull();
	const fields: Record<string, string> = {};
	let key = '';
	for (const line of (match as RegExpExecArray)[1]?.split('\n') ?? []) {
		const field = /^([a-z-]+):\s*(.*)$/.exec(line);
		if (field) {
			key = field[1] as string;
			fields[key] = (field[2] ?? '').replace(/^>-?$/, '').trim();
		} else if (key) {
			fields[key] = `${fields[key]} ${line.trim()}`.trim();
		}
	}
	return fields;
};

describe('the manifest', () => {
	const manifest = JSON.parse(read('plugins/core/.claude-plugin/plugin.json'));

	test('is named core, has an author and no version', () => {
		expect(manifest.name).toBe('core');
		expect(manifest.author.name).toBe('softistx');
		expect(manifest).not.toHaveProperty('version');
		expect(manifest.description.length).toBeGreaterThan(40);
	});
});

describe('the skill and the agent', () => {
	test('each names itself and says when to use it', () => {
		const skill = frontmatter('plugins/core/skills/use-core/SKILL.md');
		expect(skill['name']).toBe('use-core');
		expect(skill['description']).toContain('Use when');
		const agent = frontmatter('plugins/core/agents/core-upgrade-assistant.md');
		expect(agent['name']).toBe('core-upgrade-assistant');
		expect(agent['description']).toContain('Use when');
		expect(agent['tools']).toContain('Bash');
	});
});

describe('the package index', () => {
	test('the committed file is what the generator answers now', () => {
		expect(read(INDEX_PATH)).toBe(buildIndex());
		expect(isIndexCurrent()).toBe(true);
	});

	test('lists every published package', () => {
		const index = buildIndex();
		for (const folder of packageFolders()) {
			const name = JSON.parse(read(`packages/${folder}/package.json`)).name;
			expect(index).toContain(`## ${name}`);
		}
	});

	test('a private package and an `index: false` guide are skipped, a stale file is detected', () => {
		const root = mkdtempSync(join(tmpdir(), 'plugin-index-'));
		try {
			const pkg = (folder: string, extra: object) => {
				mkdirSync(join(root, 'packages', folder, 'docs'), { recursive: true });
				writeFileSync(
					join(root, 'packages', folder, 'package.json'),
					JSON.stringify({
						name: `@x/${folder}`,
						description: `the ${folder}`,
						exports: { '.': './a.js', './package.json': './package.json' },
						...extra,
					}),
				);
			};
			pkg('shown', {});
			pkg('hidden', { private: true });
			writeFileSync(join(root, 'packages/shown/docs/a.md'), '# A guide\n');
			writeFileSync(
				join(root, 'packages/shown/docs/b.md'),
				'---\nindex: false\n---\n# Internal\n',
			);
			expect(packageFolders(root)).toEqual(['shown']);
			const index = buildIndex(root);
			expect(index).toContain('`node_modules/@x/shown/docs/a.md`: A guide');
			expect(index).not.toContain('b.md');
			expect(isIndexed(join(root, 'packages/shown/docs/b.md'))).toBe(false);
			expect(isIndexCurrent(root)).toBe(false);
			mkdirSync(join(root, 'plugins/core/skills/use-core/references'), {
				recursive: true,
			});
			writeFileSync(join(root, INDEX_PATH), index);
			expect(isIndexCurrent(root)).toBe(true);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});

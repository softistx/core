import { describe, expect, test } from 'bun:test';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { githubOutputLines, writeGithubOutput } from './github-output';

describe('github output', () => {
	test('says nothing was published', () => {
		expect(githubOutputLines([])).toBe(
			'published=false\npublished-packages=[]\n',
		);
	});

	test('lists what was published on one line', () => {
		const list = [{ name: '@softistx/env', version: '1.2.3' }];
		const lines = githubOutputLines(list).split('\n');
		expect(lines[0]).toBe('published=true');
		expect(
			JSON.parse(lines[1]?.slice('published-packages='.length) ?? ''),
		).toEqual(list);
	});

	test('appends to the file', async () => {
		const dir = await mkdtemp(join(tmpdir(), 'github-output-'));
		const path = join(dir, 'out');
		await writeGithubOutput(path, []);
		await writeGithubOutput(path, [{ name: 'a', version: '1.0.0' }]);
		const raw = await readFile(path, 'utf8');
		expect(raw.split('\n').filter(Boolean)).toHaveLength(4);
	});
});

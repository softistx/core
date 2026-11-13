import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
	appendChangesetsOutput,
	changesetsGitTagEvent,
	forTarget,
	isPublished,
} from './publish';

describe('changesets/action@v2 output', () => {
	const dirs: string[] = [];
	afterAll(() =>
		Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true }))),
	);

	test('emits one NDJSON git-tag event per line', () => {
		const line = changesetsGitTagEvent(
			'@softistx/shared',
			'@softistx/shared@1.2.3',
		);
		expect(line.endsWith('\n')).toBe(true);
		expect(JSON.parse(line)).toEqual({
			type: 'git-tag',
			tag: '@softistx/shared@1.2.3',
			packageName: '@softistx/shared',
		});
	});

	test('appends events so a second publish does not clobber the first', async () => {
		const dir = await mkdtemp(join(tmpdir(), 'changesets-output-'));
		dirs.push(dir);
		const path = join(dir, 'output.ndjson');
		await appendChangesetsOutput(
			path,
			'@softistx/i18n',
			'@softistx/i18n@1.0.3',
		);
		await appendChangesetsOutput(
			path,
			'@softistx/shared',
			'@softistx/shared@1.0.4',
		);
		const raw = await readFile(path, 'utf8');
		const events = raw
			.trim()
			.split('\n')
			.map((line) => JSON.parse(line));
		expect(events).toEqual([
			{
				type: 'git-tag',
				tag: '@softistx/i18n@1.0.3',
				packageName: '@softistx/i18n',
			},
			{
				type: 'git-tag',
				tag: '@softistx/shared@1.0.4',
				packageName: '@softistx/shared',
			},
		]);
	});
});

describe('isPublished', () => {
	const answer = (status: number, body: unknown = {}) =>
		(async () =>
			new Response(JSON.stringify(body), {
				status,
			})) as unknown as typeof fetch;

	async function withToken<T>(
		token: string | undefined,
		run: () => Promise<T>,
	): Promise<T> {
		const before = process.env['GITHUB_TOKEN'];
		if (token === undefined) delete process.env['GITHUB_TOKEN'];
		else process.env['GITHUB_TOKEN'] = token;
		try {
			return await run();
		} finally {
			if (before === undefined) delete process.env['GITHUB_TOKEN'];
			else process.env['GITHUB_TOKEN'] = before;
		}
	}

	test('fails fast when GITHUB_TOKEN is unset', async () => {
		await expect(
			withToken(undefined, () =>
				isPublished('@softistx/janus', '1.0.0', answer(200)),
			),
		).rejects.toThrow('GITHUB_TOKEN is unset');
	});

	test('a 404 means never published', async () => {
		expect(
			await withToken('t', () =>
				isPublished('@softistx/janus', '1.0.0', answer(404)),
			),
		).toBe(false);
	});

	test('a 401 or 403 throws instead of answering no', async () => {
		for (const status of [401, 403]) {
			await expect(
				withToken('t', () =>
					isPublished('@softistx/janus', '1.0.0', answer(status)),
				),
			).rejects.toThrow(String(status));
		}
	});

	test('a 200 looks the version up', async () => {
		const doc = { versions: { '1.0.0': {} } };
		const ask = (v: string) =>
			withToken('t', () => isPublished('@softistx/janus', v, answer(200, doc)));
		expect(await ask('1.0.0')).toBe(true);
		expect(await ask('1.0.1')).toBe(false);
	});
});

describe('forTarget', () => {
	const pkgs = [
		{ name: '@softistx/shared', npm: false },
		{ name: '@softistx/security', npm: true },
	];

	test('GitHub Packages keeps every package, opted in or not, in order', () => {
		expect(forTarget(pkgs, 'github').map((p) => p.name)).toEqual([
			'@softistx/shared',
			'@softistx/security',
		]);
	});

	test('npm takes only the packages that opt in', () => {
		expect(forTarget(pkgs, 'npm').map((p) => p.name)).toEqual([
			'@softistx/security',
		]);
	});
});

import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { $ } from 'bun';
import {
	appendChangesetsOutput,
	changesetsGitTagEvent,
	createReleaseTag,
	forTarget,
	isPublished,
	verdictOf,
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
		const before = process.env['NPM_REGISTRY_PUBLISH_TOKEN'];
		if (token === undefined) delete process.env['NPM_REGISTRY_PUBLISH_TOKEN'];
		else process.env['NPM_REGISTRY_PUBLISH_TOKEN'] = token;
		try {
			return await run();
		} finally {
			if (before === undefined)
				delete process.env['NPM_REGISTRY_PUBLISH_TOKEN'];
			else process.env['NPM_REGISTRY_PUBLISH_TOKEN'] = before;
		}
	}

	test('fails fast when NPM_REGISTRY_PUBLISH_TOKEN is unset', async () => {
		await expect(
			withToken(undefined, () =>
				isPublished('@softistx/janus', '1.0.0', answer(200)),
			),
		).rejects.toThrow('NPM_REGISTRY_PUBLISH_TOKEN is unset');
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

describe('createReleaseTag', () => {
	const dirs: string[] = [];
	afterAll(() =>
		Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true }))),
	);

	/** A scratch repository with one commit and a local identity to tag with. */
	async function repo(): Promise<string> {
		const dir = await mkdtemp(join(tmpdir(), 'release-tag-'));
		dirs.push(dir);
		await $`git init -q`.cwd(dir).quiet();
		await $`git config user.name release-tag-spec`.cwd(dir).quiet();
		await $`git config user.email spec@example.invalid`.cwd(dir).quiet();
		await $`git commit -q --allow-empty -m init`.cwd(dir).quiet();
		return dir;
	}

	test('makes an annotated tag, the kind `git push --follow-tags` pushes', async () => {
		const dir = await repo();
		const tag = '@softistx/security@5.0.0';
		expect((await createReleaseTag(tag, dir)).exitCode).toBe(0);
		const type = await $`git cat-file -t ${tag}`.cwd(dir).quiet();
		expect(type.stdout.toString().trim()).toBe('tag');
		const subject = await $`git tag -l --format=${'%(contents:subject)'} ${tag}`
			.cwd(dir)
			.quiet();
		expect(subject.stdout.toString().trim()).toBe(tag);
	});

	test('a re-run over the tag it already made succeeds', async () => {
		const dir = await repo();
		const tag = '@softistx/shared@1.0.0';
		expect((await createReleaseTag(tag, dir)).exitCode).toBe(0);
		expect((await createReleaseTag(tag, dir)).exitCode).toBe(0);
	});
});

describe('verdictOf', () => {
	test('a failure on either registry fails the package, so it is never tagged', () => {
		expect(verdictOf(['failed'])).toBe('failed');
		expect(verdictOf(['published', 'failed'])).toBe('failed');
	});

	test('one publish makes it published; the retry after a GitHub failure is published too', () => {
		expect(verdictOf(['published', 'published'])).toBe('published');
		expect(verdictOf(['skipped', 'published'])).toBe('published');
	});

	test('everything already there is skipped', () => {
		expect(verdictOf(['skipped', 'skipped'])).toBe('skipped');
	});
});

import { describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
	appendChangesetsOutput,
	changesetsGitTagEvent,
	inDependencyOrder,
	isAlreadyPublishedError,
	isPublished,
	NPMJS,
	type Pkg,
	publishBunfig,
	publishFlags,
	publishVerdict,
	reportRun,
	requireToken,
} from './publish';

describe('changesets/action@v2 output', () => {
	test('emits one NDJSON git-tag event per line', () => {
		const line = changesetsGitTagEvent('@nxgt/shared', '@nxgt/shared@1.2.3');
		expect(line.endsWith('\n')).toBe(true);
		expect(JSON.parse(line)).toEqual({
			type: 'git-tag',
			tag: '@nxgt/shared@1.2.3',
			packageName: '@nxgt/shared',
		});
	});

	test('appends events so a second publish does not clobber the first', async () => {
		const dir = await mkdtemp(join(tmpdir(), 'changesets-output-'));
		const path = join(dir, 'output.ndjson');
		await appendChangesetsOutput(path, '@nxgt/i18n', '@nxgt/i18n@1.0.3');
		await appendChangesetsOutput(path, '@nxgt/shared', '@nxgt/shared@1.0.4');
		const raw = await readFile(path, 'utf8');
		const events = raw
			.trim()
			.split('\n')
			.map((line) => JSON.parse(line));
		expect(events).toEqual([
			{
				type: 'git-tag',
				tag: '@nxgt/i18n@1.0.3',
				packageName: '@nxgt/i18n',
			},
			{
				type: 'git-tag',
				tag: '@nxgt/shared@1.0.4',
				packageName: '@nxgt/shared',
			},
		]);
	});
});

describe('inDependencyOrder', () => {
	const pkg = (name: string, deps: string[] = []): Pkg => ({
		name,
		version: '1.0.0',
		dir: `/packages/${name}`,
		deps: new Set(deps),
	});

	test('publishes a dependency before the package that needs it', () => {
		const order = inDependencyOrder([
			pkg('@nxgt/app', ['@nxgt/core']),
			pkg('@nxgt/core'),
			pkg('@nxgt/plugin', ['@nxgt/app']),
		]);
		expect(order.map((p) => p.name)).toEqual([
			'@nxgt/core',
			'@nxgt/app',
			'@nxgt/plugin',
		]);
	});

	test('a dependency outside the workspace waits for nothing', () => {
		const order = inDependencyOrder([pkg('@nxgt/one', ['@nxgt/elsewhere'])]);
		expect(order.map((p) => p.name)).toEqual(['@nxgt/one']);
	});

	test('names the packages in a cycle rather than looping', () => {
		expect(() =>
			inDependencyOrder([
				pkg('@nxgt/a', ['@nxgt/b']),
				pkg('@nxgt/b', ['@nxgt/a']),
			]),
		).toThrow('dependency cycle between: @nxgt/a, @nxgt/b');
	});
});

describe('isPublished', () => {
	const answer = (status: number, body: unknown = {}) =>
		(async () =>
			new Response(JSON.stringify(body), {
				status,
			})) as unknown as typeof fetch;
	const registry = NPMJS;

	async function withToken<T>(
		token: string | undefined,
		run: () => Promise<T>,
	): Promise<T> {
		const before = process.env[registry.tokenEnv];
		if (token === undefined) delete process.env[registry.tokenEnv];
		else process.env[registry.tokenEnv] = token;
		try {
			return await run();
		} finally {
			if (before === undefined) delete process.env[registry.tokenEnv];
			else process.env[registry.tokenEnv] = before;
		}
	}

	test('reads anonymously when the registry token is unset', async () => {
		let auth: string | null | undefined;
		const fetcher = (async (_url: string, init?: RequestInit) => {
			auth = new Headers(init?.headers).get('authorization');
			return new Response(JSON.stringify({ versions: { '1.0.0': {} } }));
		}) as unknown as typeof fetch;
		const found = await withToken(undefined, () =>
			isPublished('@softistx/mongo', '1.0.0', registry, fetcher),
		);
		expect(found).toBe(true);
		expect(auth).toBeNull();
	});

	test('an anonymous 404 means never published', async () => {
		expect(
			await withToken(undefined, () =>
				isPublished('@softistx/mongo', '1.0.0', registry, answer(404)),
			),
		).toBe(false);
	});

	test('still throws on a 401 or 403 without a token', async () => {
		for (const status of [401, 403]) {
			await expect(
				withToken(undefined, () =>
					isPublished('@softistx/mongo', '1.0.0', registry, answer(status)),
				),
			).rejects.toThrow(String(status));
		}
	});

	test('sends the token when one is set', async () => {
		let auth: string | null | undefined;
		const fetcher = (async (_url: string, init?: RequestInit) => {
			auth = new Headers(init?.headers).get('authorization');
			return new Response('{}', { status: 404 });
		}) as unknown as typeof fetch;
		await withToken('t', () =>
			isPublished('@softistx/mongo', '1.0.0', registry, fetcher),
		);
		expect(auth).toBe('Bearer t');
	});

	test('a 404 means never published', async () => {
		expect(
			await withToken('t', () =>
				isPublished('@softistx/mongo', '1.0.0', registry, answer(404)),
			),
		).toBe(false);
	});

	test('a 401 or 403 throws instead of answering no', async () => {
		for (const status of [401, 403]) {
			await expect(
				withToken('t', () =>
					isPublished('@softistx/mongo', '1.0.0', registry, answer(status)),
				),
			).rejects.toThrow(String(status));
		}
	});

	test('a 200 looks the version up', async () => {
		const doc = { versions: { '1.0.0': {} } };
		const ask = (v: string) =>
			withToken('t', () =>
				isPublished('@softistx/mongo', v, registry, answer(200, doc)),
			);
		expect(await ask('1.0.0')).toBe(true);
		expect(await ask('1.0.1')).toBe(false);
	});
});

describe('the one registry', () => {
	test('is public npmjs, with its token from the environment', () => {
		expect(NPMJS.url).toBe('https://registry.npmjs.org');
		expect(NPMJS.tokenEnv).toBe('NPM_TOKEN');
		const text = publishBunfig(NPMJS);
		expect(text).toContain('url = "https://registry.npmjs.org/"');
		expect(text).toContain('token = "$NPM_TOKEN"');
	});
});

describe('publish', () => {
	test('E409 "previously staged" counts as published', () => {
		expect(
			isAlreadyPublishedError(
				'npm error code E409\nnpm error 409 Conflict - Cannot publish over previously staged version 1.0.0',
			),
		).toBe(true);
		expect(isAlreadyPublishedError('npm error code E403')).toBe(false);
	});

	test('an E409 "previously staged" answer is skipped, not failed', () => {
		const staged =
			'npm error code E409\nnpm error 409 Conflict - Cannot publish over previously staged version 1.0.0';
		expect(publishVerdict(false, staged)).toBe('skipped');
		expect(publishVerdict(false, 'npm error code E403')).toBe('failed');
		expect(publishVerdict(true, '')).toBe('published');
	});

	test('a 403 "previously published" answer is skipped, not failed', () => {
		const there =
			'npm error code E403\nnpm error 403 Forbidden - You cannot publish over the previously published versions: 1.0.0.';
		expect(publishVerdict(false, there)).toBe('skipped');
		expect(
			publishVerdict(false, 'npm error 403 Forbidden - no permission'),
		).toBe('failed');
	});
});

describe('publishFlags', () => {
	test('a package publishes restricted unless it says public', () => {
		expect(publishFlags(false)).toEqual(['--access', 'restricted']);
		expect(publishFlags(false, 'public')).toEqual(['--access', 'public']);
	});

	test('a dry run adds --dry-run', () => {
		expect(publishFlags(true)).toEqual(['--dry-run', '--access', 'restricted']);
	});
});

describe('requireToken', () => {
	test('a real run fails fast without NPM_TOKEN', () => {
		expect(() => requireToken({})).toThrow(
			'NPM_TOKEN is unset: it authenticates the npmjs reads and publishes',
		);
		expect(() => requireToken({ NPM_TOKEN: 't' })).not.toThrow();
	});

	test('a dry run needs no token', () => {
		expect(() => requireToken({ PUBLISH_DRY_RUN: '1' })).not.toThrow();
	});
});

describe('reportRun', () => {
	const counts = {
		published: 1,
		failed: 0,
		upToDate: 0,
		publishedPackages: [{ name: 'a', version: '1.0.0' }],
	};

	async function run(env: Record<string, string>) {
		const dir = await mkdtemp(join(tmpdir(), 'report-run-'));
		const out = join(dir, 'output');
		const logs: string[] = [];
		const log = spyOn(console, 'log').mockImplementation((...a: unknown[]) => {
			logs.push(a.join(' '));
		});
		try {
			await reportRun(counts, { ...env, GITHUB_OUTPUT: out });
		} finally {
			log.mockRestore();
		}
		return { logs: logs.join('\n'), file: Bun.file(out) };
	}

	test('a real run writes the CI output', async () => {
		const { logs, file } = await run({});
		expect(await file.text()).toContain('published=true');
		expect(logs).toContain('1 published');
	});

	test('a dry run writes no CI output and says "would be published"', async () => {
		const { logs, file } = await run({ PUBLISH_DRY_RUN: '1' });
		expect(await file.exists()).toBe(false);
		expect(logs).toContain('1 would be published (dry run)');
	});
});

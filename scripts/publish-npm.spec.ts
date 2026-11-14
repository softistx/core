import { afterAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { $ } from 'bun';
import {
	GITHUB_TARGET,
	isOnNpm,
	isRepublishConflict,
	NPM_BUNFIG,
	NPM_REGISTRY,
	npmManifest,
	optsInToNpm,
	publishOneToNpm,
	publishToNpm,
	requireNpmToken,
	SOFTISTX_TARGET,
	stagedBunfig,
	stagedManifest,
	targetOf,
} from './publish-npm';

describe('targetOf', () => {
	test('GitHub Packages when no --registry is given, as today', () => {
		expect(targetOf([])).toBe('github');
	});

	test('reads --registry npm and --registry=npm', () => {
		expect(targetOf(['--registry', 'npm'])).toBe('npm');
		expect(targetOf(['--registry=npm'])).toBe('npm');
		expect(targetOf(['--registry=github'])).toBe('github');
	});

	test('refuses anything else rather than guessing', () => {
		expect(() => targetOf(['--registry', 'npmjs'])).toThrow(
			'--registry must be',
		);
		expect(() => targetOf(['--registry'])).toThrow('--registry must be');
	});
});

describe('optsInToNpm', () => {
	test('only "nxgt": { "npm": true } opts in', () => {
		expect(optsInToNpm({ nxgt: { npm: true } })).toBe(true);
		expect(optsInToNpm({ nxgt: { npm: 'true' } })).toBe(false);
		expect(optsInToNpm({ nxgt: { entrypoints: [] } })).toBe(false);
		expect(optsInToNpm({})).toBe(false);
	});
});

describe('npmManifest', () => {
	test('sends the package to npm, public, and keeps everything else', () => {
		const source = {
			name: '@softistx/security',
			version: '5.0.0',
			publishConfig: {
				registry: 'https://npm.pkg.github.com',
				access: 'restricted',
			},
		};
		expect(npmManifest(source)).toEqual({
			name: '@softistx/security',
			version: '5.0.0',
			publishConfig: { registry: NPM_REGISTRY, access: 'public' },
		});
		expect(source.publishConfig.registry).toBe('https://npm.pkg.github.com');
	});

	test('the staged bunfig maps the scope to npm with $NPM_TOKEN, never GitHub', () => {
		expect(NPM_BUNFIG).toContain(`"@softistx" = { url = "${NPM_REGISTRY}/"`);
		expect(NPM_BUNFIG).toContain('token = "$NPM_TOKEN"');
		expect(NPM_BUNFIG).not.toContain('npm.pkg.github.com');
		expect(NPM_BUNFIG).not.toContain('GITHUB_TOKEN');
	});
});

describe('isOnNpm', () => {
	const answer = (status: number) => {
		const urls: string[] = [];
		const fetcher = (async (url: string) => {
			urls.push(url);
			return new Response('{}', { status });
		}) as unknown as typeof fetch;
		return { fetcher, urls };
	};

	test('a 200 on the version document means already published: skip', async () => {
		const { fetcher, urls } = answer(200);
		expect(await isOnNpm('@softistx/security', '5.0.0', fetcher)).toBe(true);
		expect(urls).toEqual([`${NPM_REGISTRY}/@softistx/security/5.0.0`]);
	});

	test('a 404 means never published', async () => {
		expect(
			await isOnNpm('@softistx/security', '5.0.0', answer(404).fetcher),
		).toBe(false);
	});

	test('any other status throws instead of answering no', async () => {
		for (const status of [401, 403, 500]) {
			await expect(
				isOnNpm('@softistx/security', '5.0.0', answer(status).fetcher),
			).rejects.toThrow(String(status));
		}
	});
});

describe('requireNpmToken', () => {
	test('fails fast without NPM_TOKEN', () => {
		expect(() => requireNpmToken({})).toThrow('NPM_TOKEN is unset');
		expect(() => requireNpmToken({ NPM_TOKEN: '' })).toThrow(
			'NPM_TOKEN is unset',
		);
		expect(() => requireNpmToken({ NPM_TOKEN: 'npm_x' })).not.toThrow();
	});
});

describe('publishToNpm (dry run on a fixture)', () => {
	const dirs: string[] = [];
	afterAll(() =>
		Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true }))),
	);

	test('stages the packed tarball with the npm manifest and bunfig', async () => {
		const root = await mkdtemp(join(tmpdir(), 'publish-npm-spec-'));
		dirs.push(root);
		const pkg = join(root, 'pkg');
		const workdir = join(root, 'work');
		await mkdir(join(pkg, 'dist'), { recursive: true });
		await mkdir(workdir);
		await Bun.write(
			join(pkg, 'package.json'),
			JSON.stringify({
				name: '@softistx/npm-probe',
				version: '0.0.1',
				files: ['dist'],
				publishConfig: {
					registry: 'https://npm.pkg.github.com',
					access: 'restricted',
				},
			}),
		);
		await Bun.write(join(pkg, 'dist/index.js'), 'export const x = 1;\n');

		await Bun.write(
			join(pkg, '.npmrc'),
			'//npm.pkg.github.com/:_authToken=x\n',
		);

		const result = await publishToNpm(pkg, workdir, { dryRun: true });
		expect(result.exitCode).toBe(0);
		// The packed file list `bun publish --dry-run` prints: what npm gets.
		const listed = `${result.stdout.toString()}${result.stderr.toString()}`
			.split('\n')
			.filter((line) => line.startsWith('packed '));
		expect(listed.some((line) => line.endsWith(' dist/index.js'))).toBe(true);
		expect(listed.some((line) => line.endsWith(' package.json'))).toBe(true);
		expect(listed.some((line) => /bunfig\.toml|\.npmrc/.test(line))).toBe(
			false,
		);

		const staged = join(workdir, 'package');
		expect(
			(await Bun.file(join(staged, 'package.json')).json()).publishConfig,
		).toEqual({ registry: NPM_REGISTRY, access: 'public' });
		expect(await Bun.file(join(staged, 'bunfig.toml')).text()).toBe(NPM_BUNFIG);
		expect(await Bun.file(join(staged, 'dist/index.js')).exists()).toBe(true);
		// The source manifest still targets the fixture's registry.
		expect(
			(await Bun.file(join(pkg, 'package.json')).json()).publishConfig.registry,
		).toBe('https://npm.pkg.github.com');
	});
});

describe('isRepublishConflict', () => {
	test("npm's republish refusal is a conflict", () => {
		expect(
			isRepublishConflict(
				'error: 403 Forbidden - PUT https://registry.npmjs.org/@softistx%2fsecurity - You cannot publish over the previously published versions: 5.0.0.',
			),
		).toBe(true);
		expect(isRepublishConflict('npm error code EPUBLISHCONFLICT')).toBe(true);
	});

	test('a 5xx or a token error is not', () => {
		expect(isRepublishConflict('error: 503 Service Unavailable')).toBe(false);
		expect(
			isRepublishConflict(
				'error: 403 Forbidden - Two-factor authentication or granular access token with bypass 2fa enabled is required',
			),
		).toBe(false);
	});
});

describe('publishOneToNpm', () => {
	const pkg = { name: '@softistx/security', version: '5.0.0', dir: '/nowhere' };
	const shell = async (exitCode: number, stderr = '') =>
		({
			exitCode,
			stdout: Buffer.from(''),
			stderr: Buffer.from(stderr),
		}) as unknown as $.ShellOutput;
	const run = (over: {
		onPrimary?: boolean;
		onNpm?: boolean;
		exitCode?: number;
		stderr?: string;
	}) => {
		const lines: string[] = [];
		let published = 0;
		const outcome = publishOneToNpm(pkg, {
			onPrimary: async () => over.onPrimary ?? true,
			onNpm: async () => over.onNpm ?? false,
			publish: async () => {
				published++;
				return shell(over.exitCode ?? 0, over.stderr);
			},
			log: (line) => lines.push(line),
		});
		return { outcome, lines, published: () => published };
	};

	test('publishes a version npm.softistx.com has and npm does not', async () => {
		const r = run({});
		expect(await r.outcome).toBe('published');
		expect(r.published()).toBe(1);
	});

	test('skips a version already on npm without asking npm.softistx.com', async () => {
		const r = run({ onNpm: true, onPrimary: false });
		expect(await r.outcome).toBe('skipped');
		expect(r.published()).toBe(0);
		expect(r.lines.join()).toContain('already on npm');
	});

	test('skips a version npm.softistx.com does not have yet: npm never goes first', async () => {
		const r = run({ onPrimary: false });
		expect(await r.outcome).toBe('skipped');
		expect(r.published()).toBe(0);
		expect(r.lines.join()).toContain('not on npm.softistx.com yet');
	});

	test('a republish conflict is a skip, not a failure', async () => {
		const r = run({
			exitCode: 1,
			stderr:
				'error: 403 Forbidden - You cannot publish over the previously published versions: 5.0.0.',
		});
		expect(await r.outcome).toBe('skipped');
		expect(r.lines.join()).toContain('publish conflict');
	});

	test('a 5xx still throws', async () => {
		await expect(
			run({ exitCode: 1, stderr: 'error: 502 Bad Gateway' }).outcome,
		).rejects.toThrow('502');
	});
});

describe('staged targets of the dual publish', () => {
	test('npm.softistx.com is restricted and reads NPM_REGISTRY_PUBLISH_TOKEN', () => {
		expect(
			stagedManifest({ name: '@softistx/x' }, SOFTISTX_TARGET)['publishConfig'],
		).toEqual({ registry: 'https://npm.softistx.com', access: 'restricted' });
		const bunfig = stagedBunfig(SOFTISTX_TARGET);
		expect(bunfig).toContain('url = "https://npm.softistx.com/"');
		expect(bunfig).toContain('token = "$NPM_REGISTRY_PUBLISH_TOKEN"');
	});

	test('GitHub Packages is restricted and reads GITHUB_TOKEN', () => {
		expect(
			stagedManifest({ name: '@softistx/x' }, GITHUB_TARGET)['publishConfig'],
		).toEqual({ registry: 'https://npm.pkg.github.com', access: 'restricted' });
		expect(stagedBunfig(GITHUB_TARGET)).toContain('token = "$GITHUB_TOKEN"');
	});
});

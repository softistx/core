import { describe, expect, test } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const ROOT_VAR = '$' + '{CLAUDE_PLUGIN_ROOT}';

interface Entry {
	readonly command: string;
	readonly args: readonly string[];
}
const hooks = JSON.parse(
	readFileSync(join(ROOT, 'hooks', 'hooks.json'), 'utf8'),
).hooks as Record<
	string,
	readonly { matcher?: string; hooks: readonly Entry[] }[]
>;
const entries = Object.values(hooks).flatMap((groups) =>
	groups.flatMap((g) => g.hooks),
);
const script = (e: Entry) => e.args.at(-1)?.replace(ROOT_VAR, ROOT) ?? '';

describe('the one hooks.json of nxgt-base', () => {
	test('every hook runs an existing script with no .env and the plugin bunfig', () => {
		expect(entries.length).toBeGreaterThan(0);
		for (const e of entries) {
			expect(e.command).toBe('bun');
			expect(e.args.slice(0, 2)).toEqual([
				'--no-env-file',
				`--config=${ROOT_VAR}/bunfig.toml`,
			]);
			expect(existsSync(script(e))).toBe(true);
		}
		expect(readFileSync(join(ROOT, 'bunfig.toml'), 'utf8')).not.toMatch(
			/^\s*[a-z]/m,
		);
	});

	test('no script is registered twice', () => {
		const scripts = entries.map(script);
		expect(new Set(scripts).size).toBe(scripts.length);
	});

	test('SessionStart runs one hook per part, each once', () => {
		const parts = hooks['SessionStart']?.flatMap((g) =>
			g.hooks.map((e) => script(e).split('/scripts/')[1]?.split('/')[0]),
		);
		expect(parts?.sort()).toEqual([
			'autonomy',
			'crew',
			'economy',
			'issues',
			'workflow',
		]);
	});
});

const SESSION_START = [
	['economy', 'NXGT_ECONOMY_DISABLE'],
	['autonomy', 'NXGT_AUTONOMY_DISABLE'],
	['crew', 'NXGT_CREW_DISABLE'],
] as const;

async function runStart(part: string, env: Record<string, string>) {
	const home = mkdtempSync(join(tmpdir(), 'nxgt-base-hooks-'));
	const repo = mkdtempSync(join(tmpdir(), 'nxgt-base-repo-'));
	await Bun.write(join(repo, '.git'), 'gitdir: x');
	const proc = Bun.spawn(
		['bun', join(ROOT, 'scripts', part, 'hooks', 'session-start.ts')],
		{
			stdin: new Blob([
				JSON.stringify({
					session_id: 's-1',
					cwd: repo,
					hook_event_name: 'SessionStart',
				}),
			]),
			stdout: 'pipe',
			stderr: 'pipe',
			env: {
				...process.env,
				CLAUDE_CONFIG_DIR: home,
				NXGT_CREW_HOME: join(home, 'crew'),
				...env,
			},
		},
	);
	const out = await new Response(proc.stdout).text();
	await proc.exited;
	return out.trim();
}

describe('each part keeps its own opt-out', () => {
	test.each(SESSION_START)('%s prints at session start', async (part) => {
		const out = await runStart(part, {});
		if (part !== 'crew') expect(out).toContain('additionalContext');
		else expect(out).not.toContain('systemMessage');
	});

	test.each(SESSION_START)(
		'%s is silenced by its own variable only',
		async (part, variable) => {
			const others = SESSION_START.filter(([p]) => p !== part);
			expect(await runStart(part, { [variable]: '1' })).toBe('');
			for (const [other] of others) {
				const env = { [variable]: '1' };
				const out = await runStart(other, env);
				if (other !== 'crew') expect(out).toContain('additionalContext');
			}
		},
	);
});

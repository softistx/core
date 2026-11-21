#!/usr/bin/env bun
/**
 * SessionStart: when the repository has dependencies behind their latest
 * version, add a short context pointing at the `bump-dependencies` agent.
 * Reads the 24 h cache (see `../outdated.ts`), is silent when nothing is
 * behind or there is no package.json, and never fails the session: any
 * error, or more than 6 s, prints nothing and exits 0.
 * `NXGT_OUTDATED_DISABLE=1` turns it off.
 */

import { join } from 'node:path';
import { isBumpable } from '../lib/outdated';
import { cachedCheck, isBehind, type Report, repoRoot } from '../outdated';

export function contextFor(report: Report): string | undefined {
	if (!isBehind(report)) return undefined;
	const c = report.counts;
	const top = (classes: string[]): string => {
		const seen = new Set<string>();
		const names: string[] = [];
		for (const item of report.items) {
			if (!classes.includes(item.class) || seen.has(item.name)) continue;
			seen.add(item.name);
			names.push(`${item.name} ${item.current} -> ${item.latest}`);
		}
		return names.slice(0, 4).join(', ');
	};
	const lines = [
		`nxgt-workflow: dependencies behind their latest version in ${report.repo}: ${c.patch} patch, ${c.minor} minor, ${c.major} major, ${c.ceiling} ceiling (never moved).`,
	];
	const bumpable = report.items.filter(isBumpable);
	if (bumpable.length)
		lines.push(
			`Bump without asking (${bumpable.length}): ${top(['patch', 'minor']) || top(['major'])}.`,
		);
	if (c.major)
		lines.push(`Majors become issues, not bumps: ${top(['major'])}.`);
	lines.push(
		'Run the bump-dependencies agent (nxgt-base:bump-dependencies) to land them in one build(deps) PR; the CLAUDE.md rule "Every other dependency follows its new versions too" applies.',
	);
	return lines.join('\n');
}

async function main(): Promise<void> {
	if (
		['1', 'true'].includes(
			(process.env['NXGT_OUTDATED_DISABLE'] ?? '').toLowerCase(),
		)
	)
		return;
	let cwd = process.cwd();
	try {
		const input = JSON.parse(await Bun.stdin.text()) as { cwd?: string };
		if (typeof input.cwd === 'string') cwd = input.cwd;
	} catch {
		// no usable event: use the process directory
	}
	const root = await repoRoot(cwd);
	if (!root || !(await Bun.file(join(root, 'package.json')).exists())) return;
	const report = await cachedCheck(root, {
		timeoutMs: 3000,
		refresh: false,
		cacheOnly: true,
	});
	if (!report) {
		// Cold cache: refresh in the background, say nothing this time.
		const script = join(import.meta.dir, '..', 'outdated.ts');
		Bun.spawn(
			[
				process.execPath,
				'--no-env-file',
				`--config=${join(import.meta.dir, '..', '..', '..', 'bunfig.toml')}`,
				script,
				'--quiet',
			],
			{ cwd: root, stdin: 'ignore', stdout: 'ignore', stderr: 'ignore' },
		).unref();
		return;
	}
	const additionalContext = contextFor(report);
	if (additionalContext)
		process.stdout.write(
			`${JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext } })}\n`,
		);
}

if (import.meta.main) {
	const deadline = setTimeout(() => process.exit(0), 6000);
	try {
		await main();
	} catch {
		// fail open
	}
	clearTimeout(deadline);
	process.exit(0);
}

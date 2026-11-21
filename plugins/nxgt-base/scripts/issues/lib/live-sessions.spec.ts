import { afterAll, describe, expect, test } from 'bun:test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { liveSessions } from './live-sessions';
import { removeTempDirs, tempDir } from './temp.fixtures';

afterAll(removeTempDirs);

const NOW = Date.parse('2026-10-10T12:00:00Z');
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();
const session = (id: string, over: Record<string, unknown> = {}) => ({
	version: 1,
	sessionId: id,
	cwd: `/work/${id}`,
	startedAt: ago(500),
	lastSeen: ago(1),
	edits: [],
	claims: [],
	announcements: [],
	...over,
});

function registry(records: unknown[]): string {
	const home = tempDir('crew');
	mkdirSync(join(home, 'sessions'));
	records.forEach((r, i) => {
		writeFileSync(join(home, 'sessions', `${i}.json`), JSON.stringify(r));
	});
	writeFileSync(join(home, 'sessions', 'torn.json'), '{"version":1,');
	writeFileSync(join(home, 'sessions', 'note.txt'), 'x');
	return home;
}

const none = () => undefined;

describe('the live crew sessions, read-only', () => {
	test('torn, foreign and malformed records are skipped; no registry is empty', () => {
		const home = registry([session('a'), { version: 2, sessionId: 'b' }]);
		const live = liveSessions({ NXGT_CREW_HOME: home }, NOW, undefined, none);
		expect(live.map((s) => s.sessionId)).toEqual(['a']);
		expect(
			liveSessions({ NXGT_CREW_HOME: join(home, 'missing') }, NOW, 'x', none),
		).toEqual([]);
	});

	test('drops this session, sorts by last seen and ignores the gone', () => {
		const home = registry([
			session('old', { lastSeen: ago(20) }),
			session('self'),
			session('new', { lastSeen: ago(2) }),
			session('gone', { lastSeen: ago(60) }),
		]);
		const live = liveSessions({ NXGT_CREW_HOME: home }, NOW, 'self', none);
		expect(live.map((s) => s.sessionId)).toEqual(['new', 'old']);
	});

	test('a silent session whose process is alive stays, for up to idleHours', () => {
		const home = registry([
			session('idle', { lastSeen: ago(120), pid: 1 }),
			session('ancient', { lastSeen: ago(13 * 60), pid: 1 }),
		]);
		const live = liveSessions({ NXGT_CREW_HOME: home }, NOW, 'x', () => true);
		expect(live.map((s) => s.sessionId)).toEqual(['idle']);
	});

	test('the output carries only the narrowed fields', () => {
		const home = registry([session('a', { title: 't' })]);
		const [only] = liveSessions({ NXGT_CREW_HOME: home }, NOW, 'x', none);
		expect(Object.keys(only ?? {})).not.toContain('edits');
		expect(only?.title).toBe('t');
	});
});

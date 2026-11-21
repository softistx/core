/**
 * The live crew sessions, for `issues.ts sessions`: it names the sessions to
 * tell after a filing. A read-only view over the crew part of this plugin
 * (`../../crew/lib/`: the registry reader, the liveness rule, the pid probe),
 * narrowed to the fields the issues part prints so a record that crew grows
 * never leaks into its output. It reads `<crew home>/sessions/*.json` and
 * never writes; no registry means no session, not an error.
 */

import { livePeers, type PidProbe } from '../../crew/lib/liveness';
import type { SessionRecord } from '../../crew/lib/record';
import { readSettings } from '../../crew/lib/settings';
import { crewHome, readAll } from '../../crew/lib/store';
import { probePid } from '../../crew/lib/system';

export type { PidProbe };

/** The fields the issues part reads; a crew record holds more. */
export interface CrewSession {
	readonly sessionId: string;
	readonly cwd: string;
	readonly lastSeen: string;
	readonly title?: string | undefined;
	readonly worktree?: string | undefined;
	readonly remote?: string | undefined;
	readonly branch?: string | undefined;
	readonly pid?: number | undefined;
	readonly pidStart?: string | undefined;
	readonly host?: string | undefined;
}

const narrow = (r: SessionRecord): CrewSession => ({
	sessionId: r.sessionId,
	cwd: r.cwd,
	lastSeen: r.lastSeen,
	title: r.title,
	worktree: r.worktree,
	remote: r.remote,
	branch: r.branch,
	pid: r.pid,
	pidStart: r.pidStart,
	host: r.host,
});

/** Every live session but `selfId`, most recently seen first. */
export function liveSessions(
	env: Record<string, string | undefined>,
	now: number,
	selfId: string | undefined,
	probe: PidProbe = probePid,
): CrewSession[] {
	return livePeers(
		readAll(crewHome(env)),
		selfId ?? '',
		new Date(now),
		readSettings(env),
		probe,
	).map((peer) => narrow(peer.record));
}

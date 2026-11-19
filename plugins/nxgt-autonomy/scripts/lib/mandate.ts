/**
 * The autonomy mandate the SessionStart hook puts in Claude's context, and the
 * two facts that decide whether it is sent: the opt-out, and whether the
 * session is in a git repository. Pure — every input is passed in — so the
 * specs need no session.
 */

export type Env = Record<string, string | undefined>;

/** `NXGT_AUTONOMY_DISABLE=1` (or `true`) turns the hook off. */
export function disabled(env: Env): boolean {
	const value = env['NXGT_AUTONOMY_DISABLE']?.trim().toLowerCase();
	return value === '1' || value === 'true';
}

/**
 * Whether the working directory sits in a git repository: a `.git` entry (a
 * directory, or the file a worktree has) in it or in any parent. No spawn —
 * this runs on every session start.
 */
export function insideGitRepo(
	cwd: string,
	exists: (path: string) => boolean,
): boolean {
	if (!cwd.startsWith('/')) return false;
	let dir = cwd.replace(/\/+$/, '') || '/';
	for (;;) {
		if (exists(dir === '/' ? '/.git' : `${dir}/.git`)) return true;
		if (dir === '/') return false;
		dir = dir.slice(0, dir.lastIndexOf('/')) || '/';
	}
}

/** The mandate itself: a few lines, and a pointer to the skill that details it. */
export function buildMandate(): string {
	return [
		'nxgt-autonomy: autonomous mode is the default for this session; the owner\'s go-ahead and its limits are "Autonomous mode" in ~/.claude/CLAUDE.md. The skill nxgt-autonomy:work-autonomously details it; NXGT_AUTONOMY_DISABLE=1 turns it off.',
		'- Work the queue (the work-queue.md memory file) to completion (see the last bullet). When it runs dry, run the queue-refiller if the owner said to keep going, else the improvement-scout, then nxgt-autonomy:plan-the-roadmap. Never start work the queue does not approve.',
		'- Owner decisions go through AskUserQuestion as "Questions to the owner" in ~/.claude/CLAUDE.md says; without one, recommended option first and labelled "(Recommended)". A question that returns unanswered after 5 minutes (askUserQuestionTimeout "5m") goes to the unanswered-question-resolver, which applies "Autonomous mode" in ~/.claude/CLAUDE.md.',
		'- Keep the owner informed of progress: what landed, what is under way, what is blocked and on whom.',
		"- An irreversible or outward-facing action — deleting data, force-pushing, a first publish of a package, a breaking change, spending money, messaging anyone off this machine — waits for the owner's explicit answer; carry on with other work meanwhile.",
		'- `main` is optional and moving it is not a gate: a repository without a `main` never gets one created (no push to `main` creates it); where it exists, fast-forward it to `develop` after each merge, without asking.',
		'- Never end a turn by handing back or waiting — except at a task boundary: every merged PR and published version is reported in a short line, then save the next step in the queue and keep the resume file current. The owner asks for `/clear`; propose it once, at ~50 % context, only when not in the night window ("Every finished task is signalled; the owner asks for `/clear`" in ~/.claude/CLAUDE.md).',
		'- Every PR goes through nxgt-review:review-before-a-pr, then nxgt-docs:keep-docs-current. Merges and releases follow the repository\'s AGENTS.md, else "Merges and releases" in ~/.claude/CLAUDE.md.',
	].join('\n');
}

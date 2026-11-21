/**
 * The one shell every nxgt-base hook shares: read the event from stdin, run,
 * print at most one JSON object, and exit 0 whatever happens. The plugin never
 * changes a permission or a mode and never blocks, except through the crew
 * guard's deliberate `deny`: an error is reported as a `systemMessage` and the
 * session goes on as if the hook were absent.
 *
 * Each part (economy, crew, autonomy, issues) keeps its own opt-out variable,
 * `NXGT_<PART>_DISABLE=1` (or `true`), so turning one off leaves the others on.
 */

export type HookPart = 'economy' | 'crew' | 'autonomy' | 'issues';

/** The opt-out variable of each part; the workflow part reads its own. */
const OPT_OUT: Readonly<Record<HookPart, string>> = {
	economy: 'NXGT_ECONOMY_DISABLE',
	crew: 'NXGT_CREW_DISABLE',
	autonomy: 'NXGT_AUTONOMY_DISABLE',
	issues: 'NXGT_ISSUES_DISABLE',
};

/** The fields of the event the hooks read; each hook narrows what it needs. */
export interface HookInput {
	readonly session_id?: string;
	readonly cwd?: string;
	readonly hook_event_name?: string;
	readonly tool_name?: string;
	readonly tool_input?: Record<string, unknown>;
	readonly tool_response?: unknown;
	readonly scratchpad_dir?: string;
	readonly session_title?: string;
	readonly source?: string;
	readonly agent_id?: string;
}

export type HookOutput = Record<string, unknown>;

/** The input once `runHook` has checked it names a session. */
export type SessionInput = HookInput & { readonly session_id: string };

/** Whether `NXGT_<PART>_DISABLE` is `1` or `true` (case and spaces ignored). */
export function disabled(
	part: HookPart,
	env: Record<string, string | undefined>,
): boolean {
	const value = env[OPT_OUT[part]]?.trim().toLowerCase();
	return value === '1' || value === 'true';
}

export interface RunHookOptions {
	/** The hook's name, shown when it fails. */
	readonly name?: string;
	/** Run the handler only for an event that names a session (the crew hooks). */
	readonly requireSession?: boolean;
}

export async function runHook<I extends HookInput = HookInput>(
	part: HookPart,
	handler: (
		input: I,
	) => HookOutput | undefined | Promise<HookOutput | undefined>,
	options: RunHookOptions = {},
): Promise<never> {
	let output: HookOutput | undefined;
	try {
		if (!disabled(part, process.env)) {
			const text = await Bun.stdin.text();
			const input = (text.trim() ? JSON.parse(text) : {}) as HookInput;
			if (!options.requireSession || (input.session_id ?? '') !== '') {
				output = await handler(input as I);
			}
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		const what =
			part === 'crew'
				? 'registry unavailable, nothing was checked'
				: `the ${options.name ?? 'hook'} hook failed and did nothing`;
		output = {
			systemMessage: `nxgt-${part}: ${what} (${message.slice(0, 200)}).`,
		};
	}
	if (output) process.stdout.write(`${JSON.stringify(output)}\n`);
	process.exit(0);
}

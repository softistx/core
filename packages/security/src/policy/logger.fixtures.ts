import type { PolicyLogger } from './logger';

/** A `PolicyLogger` that records every line, by level. */
export function recordingLogger() {
	const lines: Record<keyof PolicyLogger, string[]> = {
		info: [],
		warn: [],
		error: [],
	};
	const logger: PolicyLogger = {
		info: (message) => lines.info.push(message),
		warn: (message) => lines.warn.push(message),
		error: (message) => lines.error.push(message),
	};
	return { logger, lines };
}

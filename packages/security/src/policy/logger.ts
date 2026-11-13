/**
 * Where the guards and `remotePolicy()` write their logs. Any logger with
 * these three methods fits (winston, pino, `console`).
 */
export interface PolicyLogger {
	info(message: string, data?: Record<string, unknown>): void;
	warn(message: string, data?: Record<string, unknown>): void;
	error(message: string, data?: Record<string, unknown>): void;
}

/** The default: logs nothing. Pass `{ logger }` to keep the decision logs. */
export const NOOP_LOGGER: PolicyLogger = {
	info() {},
	warn() {},
	error() {},
};

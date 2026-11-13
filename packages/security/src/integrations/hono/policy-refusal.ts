import { HTTPException } from 'hono/http-exception';

/**
 * The registered symbol a `PolicyRefusal` carries, set to `true`. Registered
 * (`Symbol.for`), so a refusal thrown by a second copy of this package is
 * still recognised, and an error handler can check it without importing this
 * package.
 */
const POLICY_REFUSAL_BRAND = Symbol.for('@softistx/security/policy-refusal');

/** Why the guard refused, and the HTTP status each reason answers. */
const STATUS_BY_CODE = {
	UNAUTHENTICATED: 401,
	FORBIDDEN: 403,
	NOT_FOUND: 404,
	SERVICE_UNAVAILABLE: 503,
} as const;

export type PolicyRefusalCode = keyof typeof STATUS_BY_CODE;

export type PolicyRefusalStatus = (typeof STATUS_BY_CODE)[PolicyRefusalCode];

/**
 * What `policyGuard` throws when it refuses a request. An `HTTPException`, so
 * an app with no error handler of its own still answers with the right status;
 * its `message` is the i18n key, `messageKey`.
 *
 * Catch it with `PolicyRefusal.is(err)` rather than `instanceof`: the check
 * reads the brand, so it holds across two installed copies of the package.
 *
 * @example
 * ```ts
 * app.onError((err, c) =>
 *   PolicyRefusal.is(err)
 *     ? c.json({ message: err.messageKey, code: err.errorCode }, err.status)
 *     : c.json({ message: 'errors.internal' }, 500),
 * );
 * ```
 */
export class PolicyRefusal extends HTTPException {
	declare readonly status: PolicyRefusalStatus;
	readonly [POLICY_REFUSAL_BRAND] = true;
	readonly errorCode: PolicyRefusalCode;
	readonly messageKey: string;
	/** Why the rule refused, for the logs. Never shown to the caller. */
	readonly debugMessage?: string | undefined;

	constructor(
		errorCode: PolicyRefusalCode,
		messageKey: string,
		debugMessage?: string,
	) {
		super(STATUS_BY_CODE[errorCode], { message: messageKey });
		this.name = 'PolicyRefusal';
		this.errorCode = errorCode;
		this.messageKey = messageKey;
		this.debugMessage = debugMessage;
	}

	/** Whether `err` is a `PolicyRefusal`, from this copy of the package or another. */
	static is(err: unknown): err is PolicyRefusal {
		return (
			typeof err === 'object' &&
			err !== null &&
			(err as Record<PropertyKey, unknown>)[POLICY_REFUSAL_BRAND] === true
		);
	}
}

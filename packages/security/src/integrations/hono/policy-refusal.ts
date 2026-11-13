import { HTTPException } from 'hono/http-exception';
import {
	POLICY_REFUSAL_BRAND,
	type PolicyRefusalCode,
	type PolicyRefusalStatus,
	STATUS_BY_CODE,
} from '../../policy/refusal';

export type { PolicyRefusalCode, PolicyRefusalStatus };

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
	declare readonly errorCode: PolicyRefusalCode;
	declare readonly messageKey: string;
	/** Why the rule refused, for the logs. Never shown to the caller. */
	declare readonly debugMessage?: string | undefined;

	constructor(
		errorCode: PolicyRefusalCode,
		messageKey: string,
		debugMessage?: string,
	) {
		super(STATUS_BY_CODE[errorCode], { message: messageKey });
		this.name = 'PolicyRefusal';
		// Not enumerable, as `graphqlRefusal` does: a handler or a logger that
		// serialises the error (`JSON.stringify(err)`, a spread) never carries
		// the rule's reason. A property read still sees them.
		Object.defineProperties(this, {
			errorCode: { value: errorCode },
			messageKey: { value: messageKey },
			debugMessage: { value: debugMessage },
		});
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

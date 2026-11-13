/**
 * The registered symbol `@softistx/security` 5.0 sets to `true` on a
 * `PolicyRefusal`. A registered symbol, so a refusal from a second copy of
 * that package is still recognised.
 */
export const POLICY_REFUSAL = Symbol.for('@softistx/security/policy-refusal');

/** What the shared handlers read of a `PolicyRefusal`. */
export type PolicyRefusalShape = Error & {
	status: number;
	messageKey: string;
	errorCode: string;
	debugMessage?: string | null;
};

/**
 * Whether `err` is a policy refusal of `@softistx/security` 5.0: it carries the
 * registered brand symbol set to `true` and the fields the handlers read — an
 * integer `status` from 400 to 599, a string `messageKey` and a string
 * `errorCode`. An error with those fields but no brand is not one. Imports
 * nothing from `@softistx/security`.
 */
export function isPolicyRefusal(err: unknown): err is PolicyRefusalShape {
	if (typeof err !== 'object' || err === null) return false;
	const candidate = err as Record<PropertyKey, unknown>;
	const status = candidate['status'];
	return (
		candidate[POLICY_REFUSAL] === true &&
		typeof status === 'number' &&
		Number.isInteger(status) &&
		status >= 400 &&
		status <= 599 &&
		typeof candidate['messageKey'] === 'string' &&
		typeof candidate['errorCode'] === 'string'
	);
}

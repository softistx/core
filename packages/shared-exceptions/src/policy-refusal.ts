/**
 * The registered symbol `@softistx/security` 5.0 sets on a `PolicyRefusal`. A
 * registered symbol, so a refusal from a second copy of that package is still
 * recognised.
 */
export const POLICY_REFUSAL = Symbol.for('@softistx/security/policy-refusal');

/** What the shared handlers read of a `PolicyRefusal`, by shape. */
export type PolicyRefusalShape = Error & {
	status: number;
	messageKey: string;
	errorCode: string;
	debugMessage?: string | null;
};

/**
 * Whether `err` is a policy refusal of `@softistx/security` 5.0: carrying its
 * brand, or all of a numeric `status`, a string `messageKey` and a string
 * `errorCode`. By shape, so no package imports `@softistx/security`.
 */
export function isPolicyRefusal(err: unknown): err is PolicyRefusalShape {
	if (typeof err !== 'object' || err === null) return false;
	const candidate = err as Record<PropertyKey, unknown>;
	if (candidate[POLICY_REFUSAL] === true) return true;
	return (
		typeof candidate['status'] === 'number' &&
		typeof candidate['messageKey'] === 'string' &&
		typeof candidate['errorCode'] === 'string'
	);
}

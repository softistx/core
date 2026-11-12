import type { CompiledPolicy } from '../compile';

const POLICY_SOURCE = Symbol.for('@softistx/security.PolicySource');

/**
 * Where a guard gets its compiled policy from, now and when it changes.
 * `current()` is `null` until the source has a policy (a remote one before
 * its first pull); `subscribe` returns its unsubscribe function.
 */
export interface PolicySource {
	readonly [POLICY_SOURCE]: true;
	current(): CompiledPolicy | null;
	/**
	 * `listener(policy)` fires with each new policy, and with `null` when the
	 * source withdraws its policy (a remote one that expired or was refused).
	 * `current()` is authoritative: a guard that cannot wait for a notice reads it.
	 */
	subscribe(listener: (policy: CompiledPolicy | null) => void): () => void;
}

/** Brands an implementation as a `PolicySource`, so it can be told from raw rules. */
export function policySource(
	impl: Pick<PolicySource, 'current' | 'subscribe'>,
): PolicySource {
	return { ...impl, [POLICY_SOURCE]: true };
}

/** True for a value built with `policySource` / `staticPolicySource`. */
export function isPolicySource(value: unknown): value is PolicySource {
	return (
		typeof value === 'object' &&
		value !== null &&
		(value as Record<symbol, unknown>)[POLICY_SOURCE] === true &&
		typeof (value as PolicySource).current === 'function' &&
		typeof (value as PolicySource).subscribe === 'function'
	);
}

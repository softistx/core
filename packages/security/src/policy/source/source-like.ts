import { POLICY_SOURCE } from './brand';
import { isPolicySource } from './policy-source';

/**
 * Throws for a value that is, or tries to be, a source but is not a valid
 * one: branded without the methods, or carrying `current` / `subscribe`
 * without the brand. Raw rules would otherwise strip those keys to `{}` and
 * allow everything.
 */
export function assertNotSourceLike(value: unknown): void {
	if (typeof value !== 'object' || value === null || isPolicySource(value)) {
		return;
	}
	const branded = (value as Record<symbol, unknown>)[POLICY_SOURCE] === true;
	if (branded || 'current' in value || 'subscribe' in value) {
		throw new TypeError(
			'not a valid PolicySource: build it with `policySource({ current, subscribe })` ' +
				'(both must be functions); it is not treated as rules',
		);
	}
}

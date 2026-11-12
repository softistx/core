import { parseRules } from '../load-rules';
import { type PolicySource, policySource } from './policy-source';

export interface StaticPolicySourceOptions {
	/** `restricted` applies the remote-safe profile to `raw`. */
	profile?: 'restricted';
}

/**
 * A source over a fixed document: parsed once, always returned; `subscribe`
 * never fires. Throws at call time when `raw` is invalid.
 */
export function staticPolicySource(
	raw: unknown,
	options?: StaticPolicySourceOptions,
): PolicySource {
	const policy = parseRules(raw, options);
	return policySource({
		current: () => policy,
		subscribe: () => () => {},
	});
}

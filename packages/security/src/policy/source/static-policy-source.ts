import { type ParseRulesOptions, parseRules } from '../load-rules';
import { type PolicySource, policySource } from './policy-source';

/** What `staticPolicySource` takes: `parseRules`'s options. */
export type StaticPolicySourceOptions = ParseRulesOptions;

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

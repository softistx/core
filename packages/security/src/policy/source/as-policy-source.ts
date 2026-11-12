import { isPolicySource, type PolicySource } from './policy-source';
import { staticPolicySource } from './static-policy-source';

/**
 * A `PolicySource` as it is, or raw rules parsed once into a static one (so
 * invalid rules throw here, at call time, as they always did).
 */
export function asPolicySource(rulesOrSource: unknown): PolicySource {
	return isPolicySource(rulesOrSource)
		? rulesOrSource
		: staticPolicySource(rulesOrSource);
}

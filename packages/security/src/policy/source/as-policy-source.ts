import { isPolicySource, type PolicySource } from './policy-source';
import { assertNotSourceLike } from './source-like';
import { staticPolicySource } from './static-policy-source';

/**
 * A `PolicySource` as it is, or raw rules parsed once into a static one (so
 * invalid rules throw here, at call time, as they always did). An object that
 * is source-like but not a valid source throws instead of being read as rules.
 */
export function asPolicySource(rulesOrSource: unknown): PolicySource {
	if (isPolicySource(rulesOrSource)) return rulesOrSource;
	assertNotSourceLike(rulesOrSource);
	return staticPolicySource(rulesOrSource);
}

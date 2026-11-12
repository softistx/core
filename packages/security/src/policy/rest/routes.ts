import type { CompiledPolicy, CompiledRestRoute } from '../compile';
import { zRestRules } from './schema';

/**
 * Every method a rules file can name, read off the schema's method map so the
 * two cannot drift. `unnamedOperations` needs it to decide whether an
 * any-method route is fully named.
 */
export const REST_METHODS: readonly string[] = Object.keys(
	zRestRules.valueType.shape,
);

/**
 * The rule sets a request with this method must pass, each searched for its
 * first matching route, in document order.
 *
 * Every method faces its own rules — except HEAD, which faces two sets: its
 * own HEAD rules, then the GET rules. A server answers HEAD by running the GET
 * route (Hono does, with `ctx.req.method` still `HEAD`), so a HEAD request
 * reaches the GET handler and must pass the GET rule. A HEAD rule that
 * matches can add to that, never take away from it: both must allow. The
 * last set is the handler's, and `evaluateRest` lets it alone fall back to
 * `global.unmatched` — so with no GET rule, HEAD faces what a GET would:
 * open by default, refused under `unmatched: deny`.
 *
 * Every matcher goes through here — `evaluateRest` and `unnamedOperations`
 * — so the guard, a dry run and the coverage check cannot disagree about
 * which rules a method faces. Expects an uppercase method.
 */
export function ruleSetsForMethod(
	policy: CompiledPolicy,
	method: string,
): readonly (readonly CompiledRestRoute[])[] {
	const own = policy.restRoutesByMethod.get(method) ?? [];
	if (method !== 'HEAD') return [own];
	return [own, policy.restRoutesByMethod.get('GET') ?? []];
}

/**
 * The value a `{param}` or `:param` segment is replaced with before a path is
 * matched. It MUST stay a value no literal segment is likely to be: a
 * placeholder that could be a literal (`me`, say) would let a rule on
 * `/users/me` cover `/users/{id}`.
 */
export const DEFAULT_PLACEHOLDER = '__id__';

/** An operation path with its parameters made concrete, ready for a rule's matcher. */
export function concretePath(
	path: string,
	placeholder: string = DEFAULT_PLACEHOLDER,
): string {
	// `{id}` in OpenAPI, `:id` in a route table and in the rules file.
	return path
		.replace(/\{[^}]+\}/g, placeholder)
		.replace(/:[A-Za-z0-9_]+/g, placeholder);
}

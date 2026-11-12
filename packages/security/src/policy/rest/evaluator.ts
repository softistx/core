import type { PolicyClaims } from '../claims.types';
import type { CompiledPolicy, CompiledRestRoute } from '../compile';
import { isAuthenticated } from '../evaluation.utils';
import { evaluateKetoRungs, type KetoDeps } from '../keto-rungs';
import type { PermissionTerm } from '../permissions.types';
import { evaluateRelationsTerm } from '../relation-rungs';
import { localRefusal } from './local-checks';
import { objectsOfTerm } from './permission-paths';
import { ruleSetsForMethod } from './routes';

// ---------------------------------------------------------------------------
// Input / output types
// ---------------------------------------------------------------------------

export interface RestEvaluateInput {
	type: 'rest';
	/** HTTP method — normalised to uppercase internally. */
	method: string;
	/** Request pathname, e.g. "/api/users/123". */
	path: string;
	/** Caller's claims extracted from the access token. */
	claims: PolicyClaims;
	/**
	 * Request context made available in expression scope as `req`.
	 * Path params captured by path-to-regexp are merged into `req.params`
	 * (caller-supplied params win on key collision).
	 */
	req?: {
		body?: unknown;
		params?: Record<string, string>;
		query?: Record<string, string>;
		headers?: Record<string, string>;
		cookies?: Record<string, string>;
	};
}

/**
 * What the caller needs supplied for a rule carrying `keto` to be answerable.
 * Both are per request — the subject is this caller, and the evaluator closes
 * over this request's answer cache — so they ride on the call, not on the
 * compiled policy. Shared with the GraphQL evaluator; see `../keto-rungs.ts`.
 */
export type RestEvaluateDeps = KetoDeps;

export interface EvaluateResult {
	decision: 'ALLOW' | 'DENY' | 'NOT_APPLICABLE' | 'UNAUTHENTICATED';
	reason: string;
	/**
	 * Only on DENY, and only from a `keto` or `relations` term. Absent means FORBIDDEN — so
	 * every refusal that existed before this field did keeps answering 403.
	 */
	denial?: 'NOT_FOUND' | 'FORBIDDEN';
	/** Only on DENY. The i18n key the guard surfaces, if the rule named one. */
	message?: string;
}

// ---------------------------------------------------------------------------
// Evaluator
// ---------------------------------------------------------------------------

/**
 * Evaluate a REST request against a policy precompiled by `compilePolicy`.
 *
 * Matching strategy (first match wins, evaluated in rules document order):
 *   1. Routes for the request's HTTP method looked up directly (O(1)) —
 *      for HEAD, two sets: its own routes and the GET ones. A matching HEAD
 *      rule must allow, and so must the GET evaluation, `global.unmatched`
 *      fallback included (`ruleSetsForMethod`)
 *   2. Path pattern matched via each precompiled path-to-regexp matcher,
 *      in document order, until one matches
 *   3. Authority groups checked (AND outer / OR inner) — DENY on failure
 *   4. `permissions` (DNF over scope and the permissions claim) — DENY on failure
 *   5. Expression evaluated with `{ claims, req }` in scope — DENY on failure
 *   6. `keto` rungs, then `relations` rungs, each with its own denial — DENY
 *   7. Every check passes → ALLOW
 *
 * The relation-backed terms come last on purpose: the three checks above them are local
 * and synchronous, and there is no reason to cross the network for a question
 * that is already answerable here.
 *
 * Returns NOT_APPLICABLE when no path entry matches for that method — which
 * every caller treats as open. A path a rules file does not name is not
 * guarded by it, and adding `keto` or `relations` terms does not change that; mount the guard
 * on a prefix, and keep whatever answers the authentication floor.
 *
 * Unless the document says `global.unmatched: deny`, in which case an unnamed
 * path is REFUSED here instead — UNAUTHENTICATED for an anonymous caller,
 * DENY otherwise, the same ladder a matched rule applies. The decision is
 * taken here rather than in each guard so that every consumer inherits it:
 * `policyGuard`, the gateway's per-service guards, and oauth-api's dry-run
 * `POST /evaluate`, which would otherwise report an open path as
 * NOT_APPLICABLE while the guard in front of it refused.
 */
export async function evaluateRest(
	policy: CompiledPolicy,
	input: RestEvaluateInput,
	deps: RestEvaluateDeps = {},
): Promise<EvaluateResult> {
	const method = input.method.toUpperCase();
	// Every rule set the method faces must allow — two for HEAD, see
	// `ruleSetsForMethod`. The last set is the one for the handler that will
	// run, so it alone falls back to `global.unmatched` when nothing in it
	// matches; an earlier set (HEAD's own rules) only adds a check when one
	// of its rules matches.
	const sets = ruleSetsForMethod(policy, method);
	let allowed: EvaluateResult | undefined;
	for (const [index, routes] of sets.entries()) {
		const result =
			(await firstMatching(routes, method, input, deps)) ??
			(index === sets.length - 1
				? unmatched(policy, method, input)
				: undefined);
		if (!result || result.decision === 'NOT_APPLICABLE') continue;
		if (result.decision !== 'ALLOW') return result;
		allowed = result;
	}
	return (
		allowed ?? {
			decision: 'NOT_APPLICABLE',
			reason: `No rule matched ${method} ${input.path}`,
		}
	);
}

/** The decision of the first route in `routes` matching the path, if any. */
async function firstMatching(
	routes: readonly CompiledRestRoute[],
	method: string,
	input: RestEvaluateInput,
	deps: RestEvaluateDeps,
): Promise<EvaluateResult | undefined> {
	for (const route of routes) {
		const result = route.matcher(input.path);
		if (result !== false) {
			return evaluateRoute(route, result.params, method, input, deps);
		}
	}
	return undefined;
}

/** What a path no rule names gets: open, unless `global.unmatched` is deny. */
function unmatched(
	policy: CompiledPolicy,
	method: string,
	input: RestEvaluateInput,
): EvaluateResult {
	const reason = `No rule matched ${method} ${input.path}`;

	if (policy.global?.unmatched === 'deny') {
		// The same 401-then-403 split a matched rule makes, for the same
		// reason: the UIs re-authenticate on 401 and show a refusal on 403.
		return isAuthenticated(input.claims)
			? {
					decision: 'DENY',
					reason: `${reason}, and \`global.unmatched\` is deny`,
				}
			: {
					decision: 'UNAUTHENTICATED',
					reason: `${reason}, and \`global.unmatched\` is deny`,
				};
	}

	return { decision: 'NOT_APPLICABLE', reason };
}

/** One matched route's checks, in order: floor, authorities, permissions, expression, keto, relations. */
async function evaluateRoute(
	route: CompiledRestRoute,
	params: Partial<Record<string, string | string[]>>,
	method: string,
	input: RestEvaluateInput,
	deps: RestEvaluateDeps,
): Promise<EvaluateResult> {
	// Merge path captures with caller-supplied params; caller wins on collision
	const req = {
		...(input.req ?? {}),
		params: {
			...(params as Record<string, string>),
			...(input.req?.params ?? {}),
		},
	};

	const local = localRefusal(route, params, method, input, req);
	if (local) return local;

	// Keto rungs, in document order, each with its own denial — the
	// 404-then-403 ladder. Walked by the one function the GraphQL
	// evaluator also calls.
	const objectsOf = (term: PermissionTerm) => objectsOfTerm(term, req);
	const where = `${method} ${route.pattern}`;
	const at = `${method} ${input.path}`;
	const refusal = await evaluateKetoRungs(
		route.rule.keto,
		deps,
		objectsOf,
		where,
		at,
	);
	if (refusal) return refusal;

	// Relation rungs: the neutral term, one batched checker call per rung.
	const relationRefusal = await evaluateRelationsTerm(
		route.rule.relations,
		deps,
		objectsOf,
		where,
		at,
	);
	if (relationRefusal) return relationRefusal;

	return { decision: 'ALLOW', reason: `Matched rule for ${where}` };
}

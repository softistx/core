import { USER_HEADERS } from '@softistx/shared/models';
import { CustomException } from '@softistx/shared-exceptions';
import { logger } from '@softistx/shared-logging';
import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import type { MiddlewareHandler } from 'hono/types';
import type {
	PermissionEvaluator,
	PolicyClaims,
	PolicySubject,
	RelationChecker,
} from '../../policy';
import { evaluateRest } from '../../policy';
import { lazyKetoDeps } from '../../policy/keto-rungs';
import { asPolicySource } from '../../policy/source/as-policy-source';
import { outageReporter } from '../../policy/source/outage';
import { readPolicyRequest } from './policy-request';

/**
 * Everything a rule carrying `keto` or `relations` needs, for one request.
 *
 * Declared here rather than imported from `./keto` on purpose: that module
 * imports `stx-sdk`, and this one must not — a service whose rules file has no
 * `keto` or `relations` term should never resolve it. `oryRelations()` satisfies this shape
 * structurally.
 */
export interface PolicyPermissions {
	subject: PolicySubject | null | undefined;
	evaluatePermissions?: PermissionEvaluator;
	checkRelations?: RelationChecker;
}

export type PermissionsProvider = (ctx: Context) => PolicyPermissions;

export interface PolicyGuardOptions {
	/**
	 * Supplies the caller and the Keto evaluator for rules that carry `keto` or `relations`.
	 * Use `oryRelations()` from `@softistx/security/integrations/hono/ory`,
	 * mounted after `oryChecks(ory)`. Rules with neither term need nothing,
	 * and the provider is called only for a request whose matched rule
	 * reaches a `keto` or `relations` rung — once, however many rungs it has.
	 */
	permissions?: PermissionsProvider;
}

/**
 * Hono middleware that evaluates every incoming REST request against a
 * `rules.yaml` document.
 *
 * Must be placed **after** the token-resolution middleware (e.g. `bearerAuth`
 * or `currentUser`) so that the USER_HEADERS context variables are populated.
 *
 * Decision semantics:
 *   ALLOW           → passes through to next()
 *   UNAUTHENTICATED → responds 401 immediately
 *   DENY            → responds 403 immediately
 *   NOT_APPLICABLE  → passes through (no rule = open by default)
 *
 * The 401/403 split matters to the UIs: they re-authenticate on 401 and show
 * a "not allowed" error on 403. A matched rule refuses anonymous callers
 * unless it is marked `public`, so this guard — not a `secured()` further
 * down the chain — is what answers an expired session.
 *
 * Request reading (`readPolicyRequest`):
 *   `req.query` and `req.cookies` are what the handler reads from
 *   `ctx.req.query()` and `getCookie(ctx)` — first value of a repeated name,
 *   decoded. A JSON body (content type detected as Hono's validator does) is
 *   buffered as `req.body`; the raw request is cloned first so that
 *   downstream handlers (e.g. a reverse proxy) can still read the stream.
 *
 * `rawRules` is a raw/unvalidated rules document (e.g. a static YAML import,
 * or `loadRawRulesFromEnv`'s output) — validated and compiled internally via
 * `parseRules`, once, when `policyGuard(...)` is called, not per request. It
 * may instead be a `PolicySource` (`remotePolicy()`): each request is then
 * evaluated against `source.current()`, so the rules swap without a restart,
 * and while the source holds none the guard answers 503 (fail closed, never
 * allow). The outage is logged once per withdrawal, not per request.
 *
 * @example
 * ```ts
 * import rawRules from './rules.yaml';
 * import { policyGuard } from '@softistx/security/integrations/hono';
 *
 * app.use('/api/*', bearerAuth(), policyGuard(rawRules));
 * ```
 */
export function policyGuard(
	rawRules: unknown,
	options: PolicyGuardOptions = {},
): MiddlewareHandler {
	const source = asPolicySource(rawRules);
	const noteOutage = outageReporter(() =>
		logger.error('Policy UNAVAILABLE: the policy source holds no policy'),
	);
	return createMiddleware(async (ctx, next) => {
		const compiledPolicy = source.current();
		noteOutage(compiledPolicy);
		if (!compiledPolicy) {
			throw CustomException.serviceUnavailable({
				message: 'errors.service-unavailable',
				debugMessage: 'the policy source holds no policy',
			});
		}
		const claims: PolicyClaims = ctx.get(USER_HEADERS.CLAIMS) ?? ({} as any);
		const req = await readPolicyRequest(ctx);

		// Per request, because both halves are: the subject is this caller, and
		// the evaluator closes over this request's Keto answer cache. And only
		// once the matched rule reaches a `keto` or `relations` rung: `ketoPermissions()`
		// throws when `oryChecks` is not mounted, which must not break a route
		// that never asks the relation backend anything.
		const permissions = lazyKetoDeps(() => options.permissions?.(ctx));

		const result = await evaluateRest(
			compiledPolicy,
			{
				type: 'rest',
				method: ctx.req.method,
				path: ctx.req.path,
				claims,
				req,
			},
			permissions,
		);

		if (result.decision === 'UNAUTHENTICATED') {
			logger.error(
				`Policy UNAUTHENTICATED: ${ctx.req.method} ${ctx.req.path}, reason: ${result.reason}`,
			);
			throw CustomException.unauthorized({
				message: 'errors.unauthenticated',
				debugMessage: result.reason,
			});
		}

		if (result.decision === 'DENY') {
			logger.error(
				`Policy DENY: ${ctx.req.method} ${ctx.req.path}, user: ${callerOf(claims)}, reason: ${result.reason}`,
			);
			// `denial` is only ever set by a `keto` or `relations` term, so an authority or
			// expression refusal keeps answering exactly what it always did.
			throw result.denial === 'NOT_FOUND'
				? CustomException.notFound({
						message: result.message ?? 'errors.not-found',
						debugMessage: result.reason,
					})
				: CustomException.forbidden({
						message: result.message ?? 'errors.forbidden',
						debugMessage: result.reason,
					});
		}
		logger.info(
			`Policy ${result.decision}: ${ctx.req.method} ${ctx.req.path}, user: ${callerOf(claims)}, reason: ${result.reason}`,
		);

		return next();
	});
}

/**
 * Who to name in a decision log.
 *
 * `username` first so existing logs read exactly as they always have, then
 * `sub` — which every caller has, and which an Ory one has INSTEAD of a
 * username. Reading only `username` meant every Ory-native policy decision was
 * logged against "anonymous", authenticated or not, which is the log line you
 * would go to precisely when something went wrong.
 */
function callerOf(claims: PolicyClaims): string {
	// `||`, not `??`: an anonymous request arrives as `{}` cast to these
	// claims, so the fields are missing rather than null, and a producer that
	// wrote an empty string should not name the caller "".
	return claims.username || claims.sub || claims.clientId || 'anonymous';
}

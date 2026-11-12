import type { Context } from 'hono';
import {
	bindOryRelations,
	type OryCheck,
	type OryRelationsDeps,
} from '../ory-relations';

export type { OryRelationsDeps };

/**
 * Bind a rules file's `relations` (and `keto`) terms to the app's Ory wiring.
 *
 * This is, with its GraphQL twin, the **only** module in `@softistx/security`
 * that imports `@nxgt/ory-sdk` for relation checks, and it is its own
 * entrypoint for that reason: a service whose rules file has no `relations`
 * or `keto` term never imports it, so the optional peer never has to be
 * installed.
 *
 * It reads two things `@softistx/shared-hono` already puts on the context:
 *
 * - `ory.subject`, the caller — from `oryAuth()`.
 * - `ketoChecks`, the per-request `DataLoader` — from `oryChecks(ory)`, which
 *   must therefore be mounted **before** the guard.
 *
 * ```ts
 * app.use('/api/*', policyGuard(rawRules, { permissions: oryRelations() }));
 * ```
 */
export function oryRelations() {
	return (ctx: Context): OryRelationsDeps => {
		const check = ctx.get('ketoChecks');
		if (!check) {
			throw new Error(
				'policyGuard: a rule carries a `keto` check, but oryChecks(ory) is ' +
					'not mounted on this app — mount it before the guard. (The same ' +
					'loader serves `relations`.)',
			);
		}
		return bindOryRelations(check as OryCheck, ctx.get('ory')?.subject);
	};
}

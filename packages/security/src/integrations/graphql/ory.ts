import type { ApplyGraphqlPolicyOptions } from '../../policy/graphql/resolvers';
import { bindOryRelations, type OryCheck } from '../ory-relations';

/** The slice of a GraphQL context this adapter needs. */
interface OryGraphqlContext {
	ory?: { subject?: string | null } | null;
	ketoChecks?: OryCheck;
}

/**
 * Bind a rules file's `relations` (and `keto`) terms to the server's Ory
 * wiring. The twin of `oryRelations()` in `integrations/hono/ory`, and its own
 * entrypoint for the same reason: a server whose rules ask for no relation
 * never resolves the optional `@nxgt/ory-sdk` peer.
 *
 * It reads two things `@softistx/shared-graphql` already puts on the context:
 *
 * - `ory.subject`, the caller — from `useOryAuth(ory)`.
 * - `ketoChecks`, the per-request `DataLoader` — from `useKetoChecks(ory)`,
 *   registered **before** this runs.
 *
 * ```ts
 * applyGraphqlPolicy(schema, rawRules, {
 *   getClaims: (ctx) => (ctx as IContext).claims,
 *   permissions: oryRelations(),
 * });
 * ```
 */
export function oryRelations(): NonNullable<
	ApplyGraphqlPolicyOptions['permissions']
> {
	return (context: unknown) => {
		const ctx = (context ?? {}) as OryGraphqlContext;
		const check = ctx.ketoChecks;
		if (!check) {
			throw new Error(
				'applyGraphqlPolicy: a rule carries a `keto` check, but ' +
					'useKetoChecks(ory) is not registered on this server — register ' +
					'it before serving the policed schema. (The same loader serves ' +
					'`relations`.)',
			);
		}
		return bindOryRelations(check, ctx.ory?.subject);
	};
}

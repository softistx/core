import type { PolicyClaims } from './claims.types';

/**
 * Who to name in a decision log, for the Hono and the GraphQL guards alike.
 *
 * `username` first so existing logs read exactly as they always have, then
 * `sub` — which every caller has, and which an Ory one has INSTEAD of a
 * username. Reading only `username` meant every Ory-native policy decision was
 * logged against "anonymous", authenticated or not, which is the log line you
 * would go to precisely when something went wrong.
 */
export function callerOf(claims: PolicyClaims): string {
	// `||`, not `??`: an anonymous request arrives as `{}` cast to these
	// claims, so the fields are missing rather than null, and a producer that
	// wrote an empty string should not name the caller "".
	return claims.username || claims.sub || claims.clientId || 'anonymous';
}

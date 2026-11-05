import {
	bearerOf,
	type Ory,
	type OryPrincipal,
	OryUnavailable,
} from '@nxgt/ory-sdk';
import { claimsFromOryPrincipal } from '@softistx/security/integrations/ory';
import { type Principal, USER_HEADERS } from '@softistx/shared/models';
import { CustomException } from '@softistx/shared-exceptions';
import { logger } from '@softistx/shared-logging';
import type { ErrorHandler } from 'hono';
import { createMiddleware } from 'hono/factory';
import { env } from '../env';
import {
	type GatewayTrust,
	mockHeadersTrust,
	trustedPrincipal,
} from './gateway-trust';

export type OryAuthOptions = {
	/**
	 * Lets a route spec sign in with `mockAuthMiddleware(user, { secret })`:
	 * under `NODE_ENV=test`, a request this vouches for is the caller its
	 * `X-User-*` headers name. Without it — and outside `NODE_ENV=test` —
	 * those headers are never read.
	 */
	trustedGateway?: GatewayTrust;
};

/**
 * Authentication for an Ory-native API: the Ory stack is the authority.
 * It keeps the contract every authentication middleware here keeps, so
 * `policyGuard` and a `rules.yaml` answer 401 for `authenticated: true`
 * without knowing which authority signed the caller in:
 *
 * - `NODE_ENV=test`, a `trustedGateway` given, and a request it vouches for
 *   carrying `X-User-*` headers ⇒ the mock principal a route spec sent. The
 *   Ory principal is synthesised from it so `<module>.access.ts` sees a
 *   `subject` either way. The client writes those headers, so both gates
 *   hold: a deployment that runs with `NODE_ENV=test` still reads none
 *   without the gateway's proof.
 * - no credential, or one Kratos / Hydra does not honour ⇒ `next()` as an
 *   anonymous caller. The rules file decides whether that is a 401.
 * - Kratos, Hydra or Keto unreachable ⇒ **503**, fail closed. Never an
 *   anonymous `next()`: that turns an outage into a lockout with no error.
 * - otherwise `principal` (the repo-wide shape), `ory` (the Ory one —
 *   `subject` is what Keto receives), `accessToken` (the Bearer, if that is
 *   what came in) and `X-Claims`.
 *
 * Takes an `Ory` rather than URLs so the app builds one `createOry()` from
 * its own zod-validated env and shares it with its access layer.
 */
export function oryAuth(ory: Ory, options: OryAuthOptions = {}) {
	const { trustedGateway } = options;
	if (trustedGateway !== undefined && typeof trustedGateway !== 'function') {
		throw new TypeError(
			'oryAuth(): `trustedGateway` must be a function — gatewaySecret({ secret }), say',
		);
	}
	const mockTrust = mockHeadersTrust(env.NODE_ENV, trustedGateway);
	return createMiddleware(async (ctx, next) => {
		if (mockTrust) {
			const mockPrincipal = await trustedPrincipal(
				ctx.req.raw.headers,
				mockTrust,
			);
			if (mockPrincipal) {
				ctx.set('principal', mockPrincipal);
				ctx.set('ory', oryPrincipalFromMock(mockPrincipal));
				ctx.set(USER_HEADERS.CLAIMS, {
					sub: mockPrincipal.id,
					username: mockPrincipal.username ?? undefined,
					clientId: mockPrincipal.clientId ?? undefined,
					authorities: mockPrincipal.authorities ?? [],
					roles: mockPrincipal.roles ?? [],
					scope: mockPrincipal.scopes?.join(' '),
				});
				return next();
			}
		}

		let resolved: OryPrincipal | null;
		try {
			resolved = await ory.resolve(ctx.req.raw.headers);
		} catch (error) {
			if (!(error instanceof OryUnavailable)) throw error;
			throw serviceUnavailable(error);
		}

		if (!resolved) {
			ctx.set('ory', null);
			return next();
		}

		const principal = toPrincipal(resolved);
		logger.info(
			`Resolving principal (ory ${resolved.kind}): subject[${resolved.subject}]`,
		);

		ctx.set('principal', principal);
		ctx.set('ory', resolved);
		ctx.set('accessToken', bearerOf(ctx.req.raw.headers));
		// One mapper, shared with the GraphQL plugin, rather than this object
		// literal and its twin. The two had already drifted: this one wrote
		// `exp` as an ISO string into a field `PolicyClaims` declares
		// `number`, and the other dropped `email_verified`, `aal` and `aud`
		// altogether — so the same caller reached the same rule as two
		// different objects depending on the transport.
		ctx.set(USER_HEADERS.CLAIMS, claimsFromOryPrincipal(resolved));

		return next();
	});
}

/**
 * The 503 an `OryUnavailable` becomes — for the middleware above and for
 * `withOryUnavailable` below, so a Keto outage in a service's `isAllowed`
 * answers the same thing as a Kratos outage in `resolve`.
 */
export function serviceUnavailable(error: OryUnavailable): CustomException {
	logger.error(
		`Ory ${error.service} unavailable (${error.status}): ${JSON.stringify(error.body)}`,
	);
	return CustomException.from({
		message: 'errors.service-unavailable',
		code: 503,
		debugMessage: `ory: ${error.message}`,
	});
}

/**
 * Wraps the app's error handler so an `OryUnavailable` thrown anywhere
 * below the middleware — an access layer asking Keto, a service listing
 * tuples — is a 503 and not the generic 500. Without it the middleware's
 * own mapping only covers `resolve`, and a Keto restart would surface as
 * "Internal server error" from every guarded route:
 *
 * ```ts
 * app.onError(withOryUnavailable(createErrorHandler(translate)));
 * ```
 */
export function withOryUnavailable(handler: ErrorHandler): ErrorHandler {
	return (error, ctx) =>
		handler(
			error instanceof OryUnavailable ? serviceUnavailable(error) : error,
			ctx,
		);
}

/**
 * The repo-wide `Principal` from an Ory one. `id` is the subject — the
 * identity id or the client id — because `id` is what every existing
 * `ownerId` comparison reads, and a tuple written for `subject` must match
 * an ownership check written for `id`. No authorities and no roles: Keto
 * answers those questions per object, and an empty list is what stops a
 * `@policy`-style check from granting anything by accident.
 */
export function toPrincipal(ory: OryPrincipal): Principal {
	const principal: Principal = {
		id: ory.subject,
		username: ory.identity?.email ?? null,
		email: ory.identity?.email ?? null,
		firstName: ory.identity?.name?.first ?? null,
		lastName: ory.identity?.name?.last ?? null,
		birthDate: null,
		authorities: [],
		roles: [],
		clientId: ory.clientId ?? null,
		scopes: ory.scopes,
	};
	principal.name = principal.username || principal.clientId || undefined;
	return principal;
}

/** What a route spec's `mockUser()` looks like once it has been through Ory. */
function oryPrincipalFromMock(mock: Principal): OryPrincipal {
	return {
		subject: mock.id ?? mock.clientId ?? 'mock',
		kind: mock.clientId && !mock.id ? 'token' : 'session',
		// `@nxgt/ory-sdk`'s optional properties do not accept an explicit
		// `undefined`, so an absent value is an absent key.
		...(mock.email
			? {
					identity: {
						email: mock.email,
						name: {
							...(mock.firstName != null ? { first: mock.firstName } : {}),
							...(mock.lastName != null ? { last: mock.lastName } : {}),
						},
						verified: true,
					},
				}
			: {}),
		scopes: mock.scopes ?? [],
		...(mock.clientId != null ? { clientId: mock.clientId } : {}),
	};
}

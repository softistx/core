import type { OryPrincipal } from '@nxgt/ory-sdk';
import type { Language } from '@softistx/i18n';
import type { Principal } from '@softistx/shared/models';
import type { KetoChecker } from '../middlewares/keto-check.js';

declare module 'hono' {
	interface ContextVariableMap {
		/**
		 * The request's language: what `hono/language`'s `languageDetector()`
		 * sets, and what `@softistx/i18n` translates in. Declared by
		 * `@softistx/i18n` itself until 2.0.
		 */
		language?: Language;
		principal?: Principal | null;
		/** The Bearer token the caller sent, when that is how they signed in. */
		accessToken?: string | null;
		/**
		 * Set by `oryAuth()`: the Ory principal, `null` for an anonymous
		 * caller. `ory.subject` is the string Keto receives.
		 */
		ory?: OryPrincipal | null;
		/**
		 * Set by `oryChecks()`: the per-request Keto answer cache every
		 * `ketoCheck()` and the app's own access layer share, so asking the
		 * same question twice costs one round trip.
		 */
		ketoChecks?: KetoChecker;
		'X-User-Id'?: string | null;
		'X-User-Name'?: string | null;
		'X-User-Email'?: string | null;
		'X-User-Firstname'?: string | null;
		'X-User-Lastname'?: string | null;
		'X-User-Birthdate'?: string | null;
		'X-User-Authorities'?: string[] | null;
		'X-Roles'?: string[] | null;
		'X-Realm'?: string | null;
		'X-Scopes'?: string[] | null;
		'X-Client-Id'?: string | null;
		'X-Claims'?: Record<string, any> | null;
	}
}

/**
 * The registered symbol a policy refusal carries, set to `true`: a Hono
 * `PolicyRefusal` and the `GraphQLError` the GraphQL guard throws. Registered
 * (`Symbol.for`), so a refusal thrown by a second copy of this package is
 * still recognised, and an error handler (`isPolicyRefusal` of
 * `@softistx/shared-exceptions`) can check it without importing this package.
 */
export const POLICY_REFUSAL_BRAND = Symbol.for(
	'@softistx/security/policy-refusal',
);

/** Why the guard refused, and the HTTP status each reason answers. */
export const STATUS_BY_CODE = {
	UNAUTHENTICATED: 401,
	FORBIDDEN: 403,
	NOT_FOUND: 404,
	SERVICE_UNAVAILABLE: 503,
} as const;

export type PolicyRefusalCode = keyof typeof STATUS_BY_CODE;

export type PolicyRefusalStatus = (typeof STATUS_BY_CODE)[PolicyRefusalCode];

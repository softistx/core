import { z } from 'zod';
import { zCorsConfig, zRateLimitConfig } from './global-config.schema';

// ---------------------------------------------------------------------------
// Shared rule entry — used by both REST and GraphQL rule maps
// ---------------------------------------------------------------------------

export const zRuleEntry = z.object({
	/**
	 * Authority groups to check against the caller's claims.
	 *
	 * - null / undefined / empty array  → authenticated caller is sufficient
	 * - Outer array = AND — every group must be satisfied
	 * - Inner array = OR  — at least one authority in the group must match
	 *
	 * The check is performed against the union of claims.authorities,
	 * claims.roles, and the individual items in claims.scope (space-separated).
	 *
	 * @example [["ADMIN", "users:read"]]        — ADMIN or users:read
	 * @example [["ADMIN"], ["users:read"]]       — ADMIN and users:read
	 */
	authorities: z
		.array(z.array(z.string()))
		.nullish()
		.describe(
			'Authority groups checked against the union of claims.authorities, ' +
				'claims.roles, and space-separated claims.scope tokens. Outer array ' +
				'is AND (every group must be satisfied), inner array is OR (at ' +
				'least one authority in the group must match). Omit, or use an ' +
				'empty/null value, to require only that the caller is authenticated. ' +
				'Example: [["ADMIN", "users:read"]] means ADMIN OR users:read; ' +
				'[["ADMIN"], ["users:read"]] means ADMIN AND users:read.',
		),

	/**
	 * Named permissions as alternatives, in disjunctive normal form.
	 *
	 * Outer array = OR — one alternative must hold. Inner array = AND — every
	 * permission of that alternative must hold. A permission holds when it is
	 * one of the space-separated tokens of `claims.scope` AND, when the caller
	 * carries a `claims.permissions` list, also in that list.
	 *
	 * @example [["users:read"], ["users:write", "audit:read"]]
	 */
	permissions: z
		.array(z.array(z.string().min(1)).min(1))
		.min(1)
		.nullish()
		.describe(
			'Permission requirement in disjunctive normal form: the OUTER list is ' +
				'OR, the INNER list is AND — [["a"], ["b", "c"]] reads "a or (b and ' +
				'c)". A permission holds when it is in claims.scope AND, when the ' +
				'caller carries a claims.permissions list, also in that list. NOTE ' +
				'the nesting is the OPPOSITE of `authorities` (outer-AND / ' +
				'inner-OR) and the SAME as `relations`. An empty list or an empty ' +
				'alternative is refused: neither can admit anybody sensibly.',
		),

	/**
	 * Optional JavaScript expression evaluated against the request context.
	 * Must return a truthy value for the rule to allow the request.
	 *
	 * Available scope variables differ by evaluator type:
	 *   REST    — `claims`, `req` (body, params, query, headers, cookies)
	 *   GraphQL — `claims`, `args`, `source`, `info`
	 */
	expression: z
		.object({
			value: z
				.string()
				.describe(
					'JavaScript expression source evaluated at request time; must ' +
						'return a truthy value for the rule to allow the request. ' +
						'REST rules see `claims` and `req` (body, params, query, ' +
						'headers, cookies) in scope; GraphQL rules see `claims`, ' +
						"`args`, `source` (the resolver's parent/source value — " +
						'useful for ownership checks like `source.id === claims.sub`), ' +
						'and `info` (the GraphQLResolveInfo). Example: ' +
						'"args.input.username.toLowerCase() !== \'admin\'".',
				)
				.meta({
					// Not exhaustive, and not enforced — these just seed editor
					// autocompletion (vscode-yaml suggests `examples` as value
					// choices for a string field) with realistic starting points,
					// since the field itself is arbitrary JS and can't offer real
					// member-level completion (e.g. typing `claims.` and seeing
					// `roles`/`scope`) through a JSON Schema alone.
					examples: [
						// REST
						"req.body.username.toLowerCase() !== 'admin'",
						"req.method === 'GET' || claims.roles?.includes('ADMIN')",
						'req.params.id === claims.sub',
						// GraphQL
						"args.input.username.toLowerCase() !== 'admin'",
						'source.id === claims.sub',
						"info.fieldName !== 'ssn' || claims.roles?.includes('ADMIN')",
					],
				}),
			message: z
				.string()
				.optional()
				.describe(
					'Custom error message surfaced when the expression returns ' +
						'falsy. Defaults to "Expression check failed".',
				),
		})
		.optional()
		.describe(
			'Optional JavaScript expression check evaluated in addition to (and ' +
				'after) the authorities check.',
		),

	/**
	 * Declares that the rule requires nothing beyond a signed-in caller.
	 *
	 * Purely documentary: a matched rule already requires one. It exists
	 * because the alternatives all read wrong — `authorities: []` looks like
	 * "no constraint" and `expression: "!!claims.sub"` buries the intent in a
	 * string. Prefer it over both.
	 */
	authenticated: z
		.boolean()
		.nullish()
		.describe(
			'Declares that this route needs a signed-in caller and no ' +
				'particular authority. Documentary — every matched rule already ' +
				'requires one — but far clearer than an empty `authorities` list ' +
				'or an expression on `claims.sub`. Cannot be combined with ' +
				'`public: true`.',
		),

	/**
	 * Opts the rule out of the authentication floor, letting anonymous
	 * callers through to the authority and expression checks.
	 *
	 * For routes that carry their own credential instead of a session — a
	 * share link whose token, password and expiry the service checks itself.
	 * Everything else should stay authenticated.
	 */
	public: z
		.boolean()
		.nullish()
		.describe(
			'Lets anonymous callers reach this rule instead of being answered ' +
				'401. Only for routes that carry their own credential (e.g. a ' +
				'share-link token the service validates). Cannot be combined ' +
				'with `authenticated: true`.',
		),

	cors: zCorsConfig
		.optional()
		.describe(
			'Per-rule CORS override. Reserved for future use — not currently ' +
				'enforced by the policy evaluators in this package.',
		),

	rateLimit: zRateLimitConfig
		.optional()
		.describe(
			'Per-rule rate-limit override. Reserved for future use — not ' +
				'currently enforced by the policy evaluators in this package.',
		),
});

export type RuleEntry = z.infer<typeof zRuleEntry>;

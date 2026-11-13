---
'@softistx/security': major
---

`@softistx/security` now depends on no other `@softistx/*` package: the internal shared packages it used for its exception class, its logger and its claims key are gone from its dependencies. See the [migration guide](https://github.com/softistx/nxgt-core/blob/develop/packages/security/docs/guide/migrating-to-5.md) for before and after code.

- `policyGuard` refuses by throwing a `PolicyRefusal` (exported from `@softistx/security/integrations/hono`), an `HTTPException` carrying `errorCode`, `messageKey` and `debugMessage`, instead of a `CustomException`: 401 `UNAUTHENTICATED`, 403 `FORBIDDEN`, 404 `NOT_FOUND` (a `keto`/`relations` rung with `onDeny: NOT_FOUND`) and 503 `SERVICE_UNAVAILABLE` (a `PolicySource` holding no policy). `PolicyRefusal.is(err)` recognises one by its registered brand, across copies of the package. A refusal now answers its own status even with no error handler: `CustomException` extended `Error`, so Hono's default handler answered it 500.
- `applyGraphqlPolicy` no longer sends the rule's reason to GraphQL clients. A refusal's `message` is its i18n key (`errors.forbidden` for a plain DENY, which used to answer the reason itself) and `extensions` drop `reason`, keeping `code` (and `http.status` 503 for an outage). The reason goes to `logger.error` and stays on the error as `debugMessage`; the error carries the `PolicyRefusal` brand, `status`, `messageKey` and `errorCode`, so an error mask that recognises the brand can translate `messageKey` and show `debugMessage` in development only.
- The guard reads the claims from `ctx.get(POLICY_CLAIMS_KEY)` (`'X-Claims'`), or from the new `getClaims(ctx)` option.
- `hono` is now an optional peer dependency, needed only by `…/integrations/hono`.
- `graphql` is now an optional peer dependency (`^16.9.0 || ^17.0.0`) instead of a dependency, needed only by `…/policy/graphql` and `…/policy/coverage`, so the guard uses the app's own copy of `graphql`.
- `policyGuard` and `applyGraphqlPolicy` log nothing by default: pass `logger` (a `PolicyLogger`, `{ info, warn, error }`) to keep the decision and outage logs. `remotePolicy()` already logged nothing by default; `RemotePolicyLogger` is now an alias of `PolicyLogger`.

Migration:

- An error handler that matched `CustomException` for policy refusals: match `PolicyRefusal.is(err)` in your own `app.onError` and answer `err.status` with `err.messageKey`.
- A service importing `@softistx/security/integrations/hono` adds `hono` to its own dependencies.
- A GraphQL app installs `graphql` itself (16.9+ or 17).
- Your auth middleware sets the claims with `ctx.set(POLICY_CLAIMS_KEY, claims)`, or pass `getClaims`.
- A GraphQL client that read `extensions.reason` or a FORBIDDEN message text: match `extensions.code`; read the reason in the logs.
- To keep the logs: `policyGuard(rules, { logger })`, `applyGraphqlPolicy(schema, rules, { logger })`.

---
'@softistx/security': major
---

`@softistx/security` now depends on no `@softistx/*` package: `@softistx/shared`, `@softistx/shared-exceptions` and `@softistx/shared-logging` are gone from its dependencies.

- `policyGuard` refuses by throwing a `PolicyRefusal` (exported from `@softistx/security/integrations/hono`), an `HTTPException` carrying `errorCode`, `messageKey` and `debugMessage`, instead of a `CustomException`: 401 `UNAUTHENTICATED`, 403 `FORBIDDEN`, 404 `NOT_FOUND` (a `keto`/`relations` rung with `onDeny: NOT_FOUND`) and 503 `SERVICE_UNAVAILABLE` (a `PolicySource` holding no policy). `PolicyRefusal.is(err)` recognises one by its registered brand, across copies of the package.
- The guard reads the claims from `ctx.get(POLICY_CLAIMS_KEY)` (`'X-Claims'`, the value `USER_HEADERS.CLAIMS` had), or from the new `getClaims(ctx)` option.
- `hono` is now an optional peer dependency, needed only by `…/integrations/hono`.
- The guards and `remotePolicy()` log nothing by default: pass `logger` (a `PolicyLogger`, `{ info, warn, error }`) to `policyGuard` or `applyGraphqlPolicy` to keep the decision and outage logs. `RemotePolicyLogger` is now an alias of `PolicyLogger`.

Migration:

- An error handler that matched `CustomException` for policy refusals: use `PolicyRefusal.is(err)` (or `isPolicyRefusal` from `@softistx/shared-exceptions`; `@softistx/shared-hono` and `@softistx/shared-graphql` already handle it).
- A service importing `@softistx/security/integrations/hono` adds `hono` to its own dependencies.
- To keep the logs: `policyGuard(rules, { logger })`, `applyGraphqlPolicy(schema, rules, { logger })`.
- A service that relied on `@softistx/security` to bring in `@softistx/shared*` transitively declares them itself.

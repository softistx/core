---
'@softistx/security': major
---

`@softistx/security` now depends on no `@softistx/*` package: `@softistx/shared`, `@softistx/shared-exceptions` and `@softistx/shared-logging` are gone from its dependencies.

- `policyGuard` refuses by throwing a `PolicyRefusal` (exported from `@softistx/security/integrations/hono`), an `HTTPException` carrying `errorCode`, `messageKey` and `debugMessage`, instead of a `CustomException`: 401 `UNAUTHENTICATED`, 403 `FORBIDDEN`, 404 `NOT_FOUND` (a `keto`/`relations` rung with `onDeny: NOT_FOUND`) and 503 `SERVICE_UNAVAILABLE` (a `PolicySource` holding no policy). `PolicyRefusal.is(err)` recognises one by its registered brand, across copies of the package. A refusal now answers its own status even with no error handler: `CustomException` extended `Error`, so Hono's default handler answered it 500.
- The guard reads the claims from `ctx.get(POLICY_CLAIMS_KEY)` (`'X-Claims'`), or from the new `getClaims(ctx)` option.
- `hono` is now an optional peer dependency, needed only by `…/integrations/hono`.
- `policyGuard` and `applyGraphqlPolicy` log nothing by default: pass `logger` (a `PolicyLogger`, `{ info, warn, error }`) to keep the decision and outage logs. `remotePolicy()` already logged nothing by default; `RemotePolicyLogger` is now an alias of `PolicyLogger`.

Migration:

- An error handler that matched `CustomException` for policy refusals: match `PolicyRefusal.is(err)` in your own `app.onError` and answer `err.status` with `err.messageKey`.
- A service importing `@softistx/security/integrations/hono` adds `hono` to its own dependencies.
- Your auth middleware sets the claims with `ctx.set(POLICY_CLAIMS_KEY, claims)`, or pass `getClaims`.
- To keep the logs: `policyGuard(rules, { logger })`, `applyGraphqlPolicy(schema, rules, { logger })`.

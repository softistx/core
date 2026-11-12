---
'@softistx/shared-exceptions': minor
---

New `isPolicyRefusal(err)` (and `POLICY_REFUSAL`): recognises the 5.0 `PolicyRefusal` of `@softistx/security` by its registered symbol or by its `status`, `messageKey` and `errorCode`, without importing that package. Used by the `shared-hono` and `shared-graphql` error handlers.

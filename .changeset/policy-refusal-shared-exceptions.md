---
'@softistx/shared-exceptions': minor
---

New `isPolicyRefusal(err)`, `POLICY_REFUSAL` and `PolicyRefusalShape`: recognise the 5.0 `PolicyRefusal` of `@softistx/security` by its registered brand symbol plus an integer 400-599 `status`, a string `messageKey` and a string `errorCode`, without importing that package. Used by the `shared-hono` and `shared-graphql` error handlers.

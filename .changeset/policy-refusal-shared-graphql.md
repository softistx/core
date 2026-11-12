---
'@softistx/shared-graphql': minor
---

`createMaskError` and `createFormatError` recognise the 5.0 `PolicyRefusal` of `@softistx/security` by its registered brand symbol (no import of `@softistx/security`), translate its `messageKey` and answer `extensions.code` = its `errorCode` and `http.status` = its status. `createFormatError` sets `http.status` for a refusal, which its `CustomException` branch does not, so a 401 or 503 reaches the client's HTTP status. It takes effect with `@softistx/security` 5.0 and relies on the new `@softistx/shared-exceptions` minor. Nothing to adapt.

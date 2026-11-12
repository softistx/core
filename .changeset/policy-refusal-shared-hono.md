---
'@softistx/shared-hono': minor
---

`createErrorHandler` recognises the 5.0 `PolicyRefusal` of `@softistx/security` by its registered brand symbol (no import of `@softistx/security`), translates its `messageKey` and answers its status with the same body as a `CustomException`. It takes effect with `@softistx/security` 5.0 and relies on the new `@softistx/shared-exceptions` minor. Nothing to adapt.

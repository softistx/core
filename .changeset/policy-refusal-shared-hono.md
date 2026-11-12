---
'@softistx/shared-hono': minor
---

`createErrorHandler` recognises the 5.0 `PolicyRefusal` of `@softistx/security` by its shape and translates its `messageKey`; it answers the refusal's status with the same body as a `CustomException`. Nothing to adapt.

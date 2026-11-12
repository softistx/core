---
'@softistx/shared-graphql': minor
---

`createMaskError` and `createFormatError` recognise the 5.0 `PolicyRefusal` of `@softistx/security` by its shape, translate its `messageKey` and answer `extensions.code` = its `errorCode` and `http.status` = its status. Nothing to adapt.

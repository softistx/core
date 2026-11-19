---
'@softistx/dns': patch
'@softistx/env': patch
'@softistx/i18n': patch
'@softistx/i18n-vue': patch
'@softistx/shared': patch
'@softistx/shared-events': patch
'@softistx/shared-exceptions': patch
'@softistx/shared-graphql': patch
'@softistx/shared-hono': patch
'@softistx/shared-logging': patch
'@softistx/shared-mongo': patch
'@softistx/shared-openapi': patch
'@softistx/shared-storage': patch
---

Publishes publicly to npmjs: `publishConfig` is now `{ registry: "https://registry.npmjs.org", access: "public" }`. An app that still maps `@softistx` to npm.softistx.com keeps installing unchanged, since that registry proxies npmjs.

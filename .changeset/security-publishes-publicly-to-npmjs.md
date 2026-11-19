---
'@softistx/security': patch
---

Publishes publicly to npmjs: `publishConfig` is now `{ registry: "https://registry.npmjs.org", access: "public" }`. An app that still maps `@softistx` to npm.softistx.com keeps installing unchanged, since that registry proxies npmjs.

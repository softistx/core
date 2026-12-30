---
'@softistx/dns': patch
'@softistx/env': patch
'@softistx/i18n': patch
'@softistx/i18n-vue': patch
'@softistx/security': patch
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

The declarations now resolve under `moduleResolution: "nodenext"`: their
relative imports end in `.js`. Nothing in the API changes.

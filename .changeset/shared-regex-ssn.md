---
'@softistx/shared': patch
---

`REGEX.ssn` matches social security numbers again: its backslashes were
doubled, so it matched none. `VALIDATORS.ssn` of `@softistx/shared-mongo`,
which uses it, refused every value until this release.

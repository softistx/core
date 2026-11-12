---
'@softistx/security': minor
---

`policyGuard` and `applyGraphqlPolicy` accept a `PolicySource` (such as `remotePolicy()`) as well as raw rules. Each request is decided against `source.current()`, so rules swap without a restart. While the source holds no policy the guards fail closed: REST answers 503 and GraphQL returns an error with `extensions.code` `UNAVAILABLE`. In source mode every GraphQL field is wrapped, including each subscription's `subscribe`, and uncovered root fields are denied under `unmatched: deny`; the `strict` non-null check is skipped since the rules are unknown at wrap time. Raw rules behave as before. `remotePolicy()` also refuses, as `CLAIMS`, other rules at the floor's `ver` after a withdrawal.

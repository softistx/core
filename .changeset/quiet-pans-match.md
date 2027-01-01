---
'@softistx/dedupe': minor
---

New package: describe a record type, fetch candidates with `blockingKeys`, score
a pair with reasons field by field, and fingerprint a dismissed pair. Merge two
records with `defineMerge` and `createMergeExecutor`: a pure plan, a dry run by
default, a lease, resumable steps through your own ports, and an undo.
A versioned store never loses an edit made during a merge, and the report lists
what was edited. `@softistx/dedupe/testing` has in-memory ports.

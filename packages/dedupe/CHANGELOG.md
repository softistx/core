# @softistx/dedupe

## 0.1.0

### Minor Changes

- [#517](https://github.com/softistx/core/pull/517) [`0324eaa`](https://github.com/softistx/core/commit/0324eaacea457c61d6b2b07c94c11b8acccc1b52) Thanks [@SteveGT96](https://github.com/SteveGT96)! - New package: describe a record type, fetch candidates with `blockingKeys`, score
  a pair with reasons field by field, and fingerprint a dismissed pair. Merge two
  records with `defineMerge` and `createMergeExecutor`: a pure plan, a dry run by
  default, a lease, resumable steps through your own ports, and an undo.
  A versioned store never loses an edit made during a merge, and the report lists
  what was edited. `@softistx/dedupe/testing` has in-memory ports.

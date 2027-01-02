# @softistx/dedupe

## 0.1.1

### Patch Changes

- [#522](https://github.com/softistx/core/pull/522) [`9671286`](https://github.com/softistx/core/commit/9671286440c38bdfcec3e4e2cb0259f81b2f00be) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `defineRecordType` accepts a field with a `get` under any name, in `fields`,
  `blocking`, `names` and `dismissal`. A field without `get` must still be a key of
  the record. A name in `blocking`, `names` or `dismissal` that `fields` does not
  declare is now refused when the type is made, no longer by the type checker.

## 0.1.0

### Minor Changes

- [#517](https://github.com/softistx/core/pull/517) [`0324eaa`](https://github.com/softistx/core/commit/0324eaacea457c61d6b2b07c94c11b8acccc1b52) Thanks [@SteveGT96](https://github.com/SteveGT96)! - New package: describe a record type, fetch candidates with `blockingKeys`, score
  a pair with reasons field by field, and fingerprint a dismissed pair. Merge two
  records with `defineMerge` and `createMergeExecutor`: a pure plan, a dry run by
  default, a lease, resumable steps through your own ports, and an undo.
  A versioned store never loses an edit made during a merge, and the report lists
  what was edited. `@softistx/dedupe/testing` has in-memory ports.

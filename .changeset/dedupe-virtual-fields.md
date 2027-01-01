---
'@softistx/dedupe': patch
---

`defineRecordType` accepts a field with a `get` under any name, in `fields`,
`blocking`, `names` and `dismissal`. A field without `get` must still be a key of
the record. A name in `blocking`, `names` or `dismissal` that `fields` does not
declare is now refused when the type is made, no longer by the type checker.

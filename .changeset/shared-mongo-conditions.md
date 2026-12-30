---
'@softistx/shared-mongo': minor
---

- Export the `softDelete` plugin. It is not one of `MONGOOSE_PLUGINS`: apply it
  to the schemas that need it.
- `addFilterCondition` skips `null` and `undefined` only. `false`, `0` and `''`
  were dropped, so the query returned too much. If an empty request parameter
  must mean no filter, pass `value || undefined`.
- `VALIDATORS.required` accepts booleans, dates, `bigint`, `ObjectId` and other
  BSON values, which it reported as missing.

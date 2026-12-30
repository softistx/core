# REST helpers and validators

Root exports for building queries from request parameters and validating
schema fields.

```ts
import { buildRegexFilter, Schema, VALIDATORS } from '@softistx/shared-mongo';

const schema = new Schema({
	name: { type: String, validate: VALIDATORS.required(true) },
	score: { type: Number, validate: VALIDATORS.range([0, 100]) },
});
const byName = { name: buildRegexFilter('ada') };
```

## Queries

`buildDateRangeFilter`, `buildArrayFilter` (`and` gives `$all`, otherwise the
bare array), `addFilterCondition`, `buildRegexFilter` (escaped, case
insensitive), `buildSort`. The GraphQL counterparts with the same names are on
[`./filters`](filters.md) and behave differently.

Other root helpers: `toObjectId`, `toObjectIds`, `isValidObjectID`,
`validObjectIds`, `objectIdString`, `toObject`, `toObjects`, `checkVersion`,
`patchListString`, `patchListObjectId`, `resolveListStringPatch`,
`buildListStringPatch`, `buildListStringPatchUpdate`, `safeCreateView`,
`clearDatabase` and `MONGO_UTILS`.

The list patch builders are for `findOneAndUpdate` and allow one of `add`,
`remove` or `replace` per path. For a combination, resolve the list and assign
it with `resolveListStringPatch(current, model, value, filter)`.

## Validators

Every validator takes a value or `[value, message]` and returns
`{ message, validator }` for a schema's `validate`. A missing value passes,
except with `required`.

`VALIDATORS` has: `email`, `future`, `guid`, `ip`, `ipv4`, `ipv6`, `mac`,
`max`, `maxLength`, `min`, `minLength`, `negative`, `notBlank`, `notEmpty`,
`objectId`, `past`, `pattern`, `phone`, `positive`, `range`, `required`,
`size`, `ssn`, `street`, `time`, `url`, `uuid`, `zipCode`.

`required` refuses `null`, `undefined`, an empty string, array, object, map,
set or buffer. A boolean, a number, a `bigint`, a `Date`, an `ObjectId` and
any other BSON value count as present, `false` and `0` included.

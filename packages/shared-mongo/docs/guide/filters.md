# GraphQL filters

Turn structured filter input into MongoDB conditions, from
`@softistx/shared-mongo/filters`.

```ts
import {
	buildNumberFilter,
	buildStringFilter,
	combineFilters,
} from '@softistx/shared-mongo/filters';

const filter = combineFilters(
	[
		{ name: buildStringFilter({ operator: 'CONTAINS', value: 'ada' }) },
		{ age: buildNumberFilter({ operator: 'GTE', value: 18 }) },
	],
	'AND',
);
```

| Builder | Input |
| --- | --- |
| `buildStringFilter` | `{ operator, value?, values?, caseSensitive? = false }` |
| `buildNumberFilter` | `{ operator, value?, values? }` |
| `buildDateRangeFilter` | `{ from, to, eq, before, after }` |
| `buildArrayFilter` | `{ operator? = 'ANY', values }` |
| `buildObjectIDFilter` | `{ eq, ne, in, notIn, exists }` |
| `buildBooleanFilter` | `{ eq }` |
| `buildLogicalFilter(filter, build)` | nested logical input |
| `buildSort` | a sort object with `'ASC'` or `'DESC'` |

The `REGEX` string operator is not escaped: do not give it user input.
`addFilterCondition` skips a falsy condition, so a result of `false` or `0` is
dropped; assign those yourself.

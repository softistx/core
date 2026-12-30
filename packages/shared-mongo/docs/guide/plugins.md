# Plugins and pagination

Schema plugins, applied with `applyPlugins`.

```ts
import { applyPlugins, MONGOOSE_PLUGINS, Schema } from '@softistx/shared-mongo';

const schema = new Schema({ title: String });
applyPlugins(schema, [
	MONGOOSE_PLUGINS.shared,
	MONGOOSE_PLUGINS.errors,
	MONGOOSE_PLUGINS.pagination,
	MONGOOSE_PLUGINS.leanVirtuals,
	MONGOOSE_PLUGINS.autopopulate,
]);
```

| Plugin | Adds |
| --- | --- |
| `shared` | `ensureExists`, `requireById`, version handling on `findOneAndUpdate` |
| `errors` | turns Mongoose errors into `CustomException` (400); a duplicate key is `errors.duplicate-key` |
| `pagination` | the statics below |
| `leanVirtuals`, `autopopulate` | the Mongoose community plugins |

| Static | Arguments | Returns |
| --- | --- | --- |
| `paginate` | `{ first, last, before, after, filter, extraFilter, deleted }` | a connection: `edges`, `pageInfo`, `totalCount` |
| `paginateList` | `docs`, `{ first, last, before, after }` | the same, in memory |
| `paginateOffset` | `{ filter, sort, page = 1, size = 20, populate, deleted }` | `{ data, metadata }` |
| `paginateListOffset` | `docs`, `{ page, size }` | the same, in memory |
| `cursorPaginate` | cursor options | `{ data, metadata }` ordered by `_id`; the cursor is the id |

Page sizes are capped at 100; `paginate` defaults to 100. `paginate` does not
apply `populate`, and its `totalCount` counts the filter restricted by the
cursor. Passing both `first` and `last` throws.

## Soft delete

`softDelete` is a plugin of its own, not one of `MONGOOSE_PLUGINS`: apply it
only to the schemas that keep their deleted documents.

```ts
import { applyPlugins, MONGOOSE_PLUGINS, Schema, softDelete } from '@softistx/shared-mongo';

const schema = new Schema({ title: String });
applyPlugins(schema, [MONGOOSE_PLUGINS.shared, softDelete]);
```

It adds a `deleted` field and the `softDeleteById` and `restoreById` statics.
`find`, `findOne`, `countDocuments`, `findOneAndUpdate`, `findOneAndReplace`,
`updateOne`, `updateMany`, `replaceOne` and `aggregate` then leave deleted
documents out; each has a `Deleted` and a `WithDeleted` variant.

For `id`-based errors, see [troubleshooting](../troubleshooting.md).

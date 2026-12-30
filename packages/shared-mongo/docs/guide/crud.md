# CRUD, audit and integrity

`MongoCrudService` gives a model find, create, update and delete with audit and
integrity checks.

```ts
import {
	applyPlugins,
	model,
	MongoCrudService,
	MONGOOSE_PLUGINS,
	Mutex,
	Schema,
	type HydratedDocument,
	type Model,
} from '@softistx/shared-mongo';

type Bookmark = { url: string };
type BookmarkDocument = HydratedDocument<Bookmark>;

const schema = new Schema<Bookmark>({ url: String });
applyPlugins(schema, [MONGOOSE_PLUGINS.shared, MONGOOSE_PLUGINS.errors]);
const BookmarkModel = model<Bookmark>('Bookmark', schema);

export class BookmarkService extends MongoCrudService<
	BookmarkDocument,
	Bookmark,
	Partial<Bookmark>
> {
	protected model = BookmarkModel as unknown as Model<BookmarkDocument>;
	protected mutex = new Mutex();
}
```

```ts
abstract class MongoCrudService<D, CInput, UInput, P = Principal> {
	constructor(principal?: P);
	find(filter);
	findById(id); // throws 404
	create(input);
	update(id, input);
	deleteMany(ids);
	delete(id);
}
```

- `P` is the principal type; only `name` is read, for `createdBy` and
  `lastModifiedBy`.
- Hooks to override: `buildCreateData`, `buildUpdateData`, `beforeCreate`,
  `beforeUpdate`, `beforeDeleteMany`.
- `delete(id)` uses `ensureExists`, so the model needs `MONGOOSE_PLUGINS.shared`.

## Integrity

Blockers refuse a deletion, cascades clean up inside its transaction. Register
them under `Model.modelName` (never `Model.name`, which is `"model"`).

```ts
import { integrityRegistry, model, Schema } from '@softistx/shared-mongo';

const Role = model('Role', new Schema({ name: String }));
const Member = model('Member', new Schema({ role: String }));

integrityRegistry.registerBlocker({
	id: 'member-role',
	model: Role.modelName,
	errorCode: 'errors.bad-request',
	blocker: (ids) => Member.countDocuments({ role: { $in: ids } }),
});
```

A blocked deletion throws a 409 whose message is the first failing
`errorCode`, with `options: { ids, blockedBy }`. `registerCascade` takes
`{ id, model, cascade: (ids) => Promise<void> }`. A repeated `id` is ignored.

## Audit

Writes are recorded in the `Audit` collection. `AuditService` reads it
(`findChanges`, `findChangesPaginated`, `findChangesPaginatedByCollection`,
`findChangesPaginatedByCollectionAndOid`). `runWithChangesListening` and
`auditChanges` are the lower-level functions, and `registerAuditSubscription`
feeds a pubsub.

# Troubleshooting

Messages such as `errors.duplicate-key` are keys on a `CustomException`; render
them with `translate` from `@softistx/i18n`. The original error is in
`debugMessage`.

## `errors.duplicate-key`

**When:** a write through a schema with `MONGOOSE_PLUGINS.errors`; status 400.
**Why:** a unique index refused the value.
**Fix:** change the value, or find the existing document first.

## `errors.cast-failed`

**When:** a query or write with a value of the wrong type; status 400.
**Why:** for example an invalid ObjectId. `options.field` names the field.
**Fix:** validate the input, for example with `isValidObjectID`.

## `errors.optimistic-lock-failed`

**When:** a save, or `checkVersion`; status 400.
**Why:** the document changed since it was read.
**Fix:** reload and apply the change again.

## `errors.server-connection-failed`

**When:** any operation; status 400.
**Why:** Mongoose could not select a server.
**Fix:** check the connection string and that MongoDB is running.

## `errors.could-not-use-first-and-last-together`

**When:** `paginate`, `paginateList` or `cursorPaginate`.
**Why:** both `first` and `last` were given.
**Fix:** send one.

## `errors.list-patch-one-operation-per-path`

**When:** `buildListStringPatch` or `buildListStringPatchUpdate`; status 400.
**Why:** two of `add`, `remove` and `replace` on one path.
**Fix:** send separate updates, or use `resolveListStringPatch`.

## `clearDatabase refused to run: NODE_ENV="…", database="…". …`

**When:** `clearDatabase()`.
**Why:** it runs only with `NODE_ENV=test` on a database ending in `-test`.
**Fix:** point the test run at a test database. Do not bypass the guard.

## `migrations.errors.missing-uri: provide `uri` in options or set MONGODB_URI`

**When:** `migrate`.
**Fix:** pass `uri` or set `MONGODB_URI`.

## `migrations.errors.directory-not-found: <dir>`

**When:** running migrations.
**Why:** `migrationsDir` does not exist from the working directory.
**Fix:** pass an existing path.

## `migrations.errors.missing-up-export: <filename>`

**When:** loading a migration.
**Fix:** export an `up` function from the file.

## `migrations.errors.not-found: <name>`

**When:** `up` or `down` with a name.
**Why:** no migration has that name.
**Fix:** check the names with `MigrationRunner.list()`.

## `migrations.errors.missing-down-export: <name>`

**When:** `down`.
**Fix:** export a `down` function, or do not revert that migration.

## `First argument  must ne less than or equal to the second argument`

**When:** `VALIDATORS.range` or `VALIDATORS.size`.
**Why:** the pair is reversed.
**Fix:** pass `[min, max]`.

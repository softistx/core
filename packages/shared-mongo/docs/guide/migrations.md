# Migrations

Run ordered migration files against MongoDB. The runner uses transactions, so
the URI must point at a replica set.

```ts
import { migrate } from '@softistx/shared-mongo';

await migrate('create', {
	migrationsDir: './migrations',
	create: { name: 'add-user-indexes' },
});
await migrate('up', { migrationsDir: './migrations' });
```

```ts
migrate(operation = 'list', options: { migrationsDir, uri?, up?, down?, create? }): Promise<void>
```

| Option | Default | Effect |
| --- | --- | --- |
| `migrationsDir` | required | folder of migration files |
| `uri` | `MONGODB_URI` | connection string |
| `up` | none | `{ name?, dryRun? }` |
| `down` | none | options for reverting |
| `create` | none | `{ name }` for a new file |

`migrate` connects and disconnects the default Mongoose connection. It returns
nothing: to read the list, use `withMigrationRunner` or `MigrationRunner`
(`{ migrationsDir, connection }`, with `up`, `down`, `list`, `create`).

A file is named `<digits>-<name>.ts` and exports `up(db, session)`, and
optionally `down`. A lock serialises calls inside one process only; across
processes, use your own lock.

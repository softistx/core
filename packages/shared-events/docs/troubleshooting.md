# Troubleshooting

The messages below come from `bullmq`, which this package wraps.

## `Worker requires a connection`

**When:** `createWorker` is given options.
**Why:** passing `opts` replaces the default, and yours has no `connection`.
**Fix:** `createWorker(name, processor, { connection: { url } })`.

## `Queue name cannot contain :`

**When:** creating a queue, worker or event listener.
**Why:** the name has a colon.
**Fix:** use another separator, such as `-`.

## `Queue name must be provided`

**When:** creating a queue, worker or event listener.
**Why:** the name is empty.
**Fix:** pass one, for example `QUEUE_SALES_EVENTS`.

## `BullMQ: Your redis options maxRetriesPerRequest must be null.`

**When:** you pass your own ioredis options or instance to a worker.
**Why:** `maxRetriesPerRequest` is set.
**Fix:** set it to `null`, or pass `{ url }` as the connection.

# Core queues

BullMQ helpers and the event envelope. They need a Redis server.

```ts
import { createQueue, createWorker } from '@softistx/shared-events/core';
import type { EventPayload } from '@softistx/shared-events/core';

const connection = { url: 'redis://localhost:6379' };
const queue = createQueue('reports', { connection });
await queue.add('report.requested', { data: { id: 'r1' } });

createWorker<EventPayload<{ id: string }>>(
	'reports',
	async (job) => console.log(job.data.data.id),
	{ connection },
);
```

```ts
createQueue(name: string, opts?: QueueOptions)
createWorker(name, processor = null, opts = { connection: { url: 'redis://localhost:6379' } })
createQueueEvents(name: string, opts?: QueueEventsOptions)
```

- `createWorker` adds `removeOnComplete: { count: 1000 }` and
  `removeOnFail: { count: 5000 }` unless you give your own.
- The default connection of `createWorker` applies only when you omit `opts`
  entirely. An `opts` object needs its own `connection`.
- `Job`, `Queue` and `Worker` are re-exported from `bullmq`.

`EventPayload<T>` is `{ data: T; user?: EventActor | null }`, and `EventActor`
is `{ name?, sub?, username? }`. The types `ExtractDataType`,
`ExtractResultType` and `ExtractNameType` help type a worker.

# @softistx/shared-events

The event payload types and BullMQ queue plumbing shared between producers
and consumers, so that the two cannot drift.

## Install

```bash
bun add @softistx/shared-events
```

Public on npmjs; a registry that proxies npmjs keeps working.

TypeScript is a peer:
`^6.0.3 || ^7.0.0`, the same range in every `@softistx/*` package, so the set
installs with either.

## Subpaths

| Subpath | What is in it |
| --- | --- |
| `@softistx/shared-events` | queue helpers and the re-exported domains |
| `@softistx/shared-events/core` | `EventPayload`, `EventActor`, `createQueue`, `createWorker`, `createQueueEvents` |
| `@softistx/shared-events/sales` | `SALES_EVENT_NAMES`, `QUEUE_SALES_EVENTS`, `createSalesEventsQueue` |
| `@softistx/shared-events/finance` | `FINANCE_EVENT_NAMES`, `QUEUE_FINANCE_EVENTS`, `createFinanceEventsQueue` |
| `@softistx/shared-events/entities` | `ENTITIES_EVENT_NAMES`, patient and customer queues |

The root re-exports every domain. Import from a subpath when you want one
domain and not the others.

## Events

| Domain | Names |
| --- | --- |
| sales | `order.confirmed`, `order.shipped`, `order.cancelled`, `order.returned`, `purchase.received` |
| finance | `invoice.created`, `invoice.posted`, `invoice.paid`, `payment.created`, `payroll.posted` |
| entities | `patient.created`, `customer.provisioned` |

Every payload is `EventPayload<T>`: `{ data: T, user?: EventActor | null }`.
`EventActor` is `{ name?, sub?, username? }` — deliberately not `Principal`.
A job queue has no business knowing the shape of an authenticated caller, and
importing it made this package and `@softistx/shared` depend on each other.

```ts
import { SALES_EVENT_NAMES, createSalesEventsQueue } from '@softistx/shared-events/sales';
import { createWorker, createQueue, createQueueEvents } from '@softistx/shared-events/core';

const queue = createSalesEventsQueue(redisUrl);
await queue.add(SALES_EVENT_NAMES.ORDER_CONFIRMED, { data: { order, items }, user });
```

`./core` re-exports `Job`, `Queue` and `Worker` from `bullmq`. Take them from
here, not from `bullmq` directly, so there is one copy. `createWorker` defaults
its Redis connection to `redis://localhost:6379` only when you omit the options
argument entirely.

Patient and customer events are **two queues** (`patient-events`,
`customer-events`). A BullMQ worker competes for every job on the queue name
it is attached to, so two services cannot share one queue without
racing each other for jobs meant for the other one.

## Things that bite

- **Adding an event is a release of this package before it is a change in
  either consumer.** A type imported from `src/`
  typechecks locally and is missing for the other side.
- **Do not import `Principal` here.** The cycle is what this package was split
  to break.

## Documentation

- [Guides](docs/README.md)
- [Troubleshooting](docs/troubleshooting.md)

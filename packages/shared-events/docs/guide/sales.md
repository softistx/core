# Sales events

Names, payload types and the queue for `sales-events`.

```ts
import {
	createSalesEventsQueue,
	SALES_EVENT_NAMES,
} from '@softistx/shared-events/sales';

const queue = createSalesEventsQueue('redis://localhost:6379');
await queue.add(SALES_EVENT_NAMES.ORDER_CONFIRMED, {
	data: { order: 'o1', items: [{ article: 'a1', quantity: 2 }] },
});
```

| Key of `SALES_EVENT_NAMES` | Name | Payload type |
| --- | --- | --- |
| `ORDER_CONFIRMED` | `order.confirmed` | `OrderConfirmedPayload` |
| `ORDER_SHIPPED` | `order.shipped` | `OrderShippedPayload` |
| `ORDER_CANCELLED` | `order.cancelled` | `OrderCancelledPayload` |
| `ORDER_RETURNED` | `order.returned` | `OrderReturnedPayload` |
| `PURCHASE_RECEIVED` | `purchase.received` | `PurchaseReceivedPayload` |

Also exported: `QUEUE_SALES_EVENTS`, `SalesEventName`, `SalesEventJob`.
Consume with `createWorker` from [core](core.md).

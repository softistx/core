# Finance events

Names, payload types and the queue for `finance-events`.

```ts
import {
	createFinanceEventsQueue,
	FINANCE_EVENT_NAMES,
} from '@softistx/shared-events/finance';

const queue = createFinanceEventsQueue('redis://localhost:6379');
await queue.add(FINANCE_EVENT_NAMES.INVOICE_PAID, { data: { invoice: 'i1' } });
```

| Key of `FINANCE_EVENT_NAMES` | Name | Payload type |
| --- | --- | --- |
| `INVOICE_CREATED` | `invoice.created` | `InvoiceCreatedPayload` |
| `INVOICE_POSTED` | `invoice.posted` | `InvoicePostedPayload` |
| `INVOICE_PAID` | `invoice.paid` | `InvoicePaidPayload` |
| `PAYMENT_CREATED` | `payment.created` | `PaymentCreatedPayload` |
| `PAYROLL_POSTED` | `payroll.posted` | `PayrollPostedPayload` |

Also exported: `QUEUE_FINANCE_EVENTS`, `FinanceEventName`, `FinanceEventJob`.
Consume with `createWorker` from [core](core.md).

# Entity events

Patient and customer events, on two separate queues (`patient-events` and
`customer-events`) so that their workers do not compete for each other's jobs.

```ts
import {
	createPatientEventsQueue,
	ENTITIES_EVENT_NAMES,
} from '@softistx/shared-events/entities';

const queue = createPatientEventsQueue('redis://localhost:6379');
await queue.add(ENTITIES_EVENT_NAMES.PATIENT_CREATED, {
	data: { patientId: 'p1', mrn: 'M-1', firstName: 'Ada', lastName: 'Byron' },
});
```

| Key of `ENTITIES_EVENT_NAMES` | Name | Payload type | Queue factory |
| --- | --- | --- | --- |
| `PATIENT_CREATED` | `patient.created` | `PatientCreatedPayload` | `createPatientEventsQueue` |
| `CUSTOMER_PROVISIONED` | `customer.provisioned` | `CustomerProvisionedPayload` | `createCustomerEventsQueue` |

Also exported: `QUEUE_PATIENT_EVENTS`, `QUEUE_CUSTOMER_EVENTS`,
`PatientEventJob`, `CustomerEventJob`.

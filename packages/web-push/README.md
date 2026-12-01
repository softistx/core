# @softistx/web-push

Send Web Push notifications from a server. VAPID signing (RFC 8292), `aes128gcm`
payload encryption (RFC 8291 over RFC 8188), the `TTL`, `Urgency` and `Topic`
headers, and a typed outcome that tells you what to do next. Web Crypto only: no
native module, no third-party crypto dependency, uses only `crypto.subtle` and `fetch`; developed and tested on Bun.

It sends. It does not store subscriptions, queue or retry for you: you get a
`SendOutcome` and decide.

| Import | What |
| --- | --- |
| `@softistx/web-push` | `createWebPushSender`, `generateVapidKeys`, `checkVapidKeys`, `assertVapidKeys`, `WebPushConfigError`, `checkEndpoint`, `isSafeEndpoint`, `signVapidJwt`, `verifyVapidJwt`, `vapidAuthorization`, `parseRetryAfter`, `outcomeOf`, `toBase64Url`, `fromBase64Url`, the constants `MAX_PAYLOAD_BYTES` (3993) and `VAPID_TOKEN_SECONDS` (12 h), and the types `PushSubscriptionData`, `VapidConfig`, `SendOptions`, `SendOutcome`, `PushUrgency`, `RefusalReason`, `WebPushSender`, `WebPushSenderOptions` |
| `@softistx/web-push/testing` | `createFakeWebPushSender`, `createTestSubscription`, `encryptFor`, `encryptPayload`, `decryptPayload`, and the types `FakeWebPushSender`, `TestSubscription`, `RecordedSend` |

## Install

```sh
bun add @softistx/web-push
```

No runtime dependency. The `typescript` peer is only for the shipped types.

## Generate the VAPID keys once

```ts
import { generateVapidKeys } from '@softistx/web-push';

console.log(await generateVapidKeys());
// { publicKey: 'BN...', privateKey: '...' }  -> VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY
```

Keep the private key secret. Give the public key to the browser as
`applicationServerKey` when it subscribes. Changing the pair invalidates every
existing subscription.

## Send

```ts
import { createWebPushSender, type PushSubscriptionData } from '@softistx/web-push';

// Schematic: `subscription`, `deleteSubscription`, `retryLater` and `log` are your own.
// Throws WebPushConfigError at start-up when a key or the subject is wrong.
const push = await createWebPushSender({
	vapid: {
		publicKey: process.env.VAPID_PUBLIC_KEY!,
		privateKey: process.env.VAPID_PRIVATE_KEY!,
		subject: process.env.VAPID_SUBJECT!, // 'mailto:ops@example.com'
	},
});

declare const subscription: PushSubscriptionData;
const outcome = await push.send(
	subscription, // { endpoint, keys: { p256dh, auth } } from the browser's toJSON()
	JSON.stringify({ title: 'Order shipped', url: '/orders/42' }),
	{ ttl: 3600, urgency: 'normal', topic: 'order-42' },
);

switch (outcome.kind) {
	case 'sent': break;
	case 'gone': await deleteSubscription(subscription.endpoint); break; // 404 / 410
	case 'retryable': await retryLater(outcome.retryAfterMs); break;     // 429, 5xx, network
	case 'refused': log(outcome.reason, outcome.detail); break;          // final
}
```

`send` never throws for a refusal or a network failure. The payload is a string
or bytes, at most 3993 bytes.

| Outcome | When | Do |
| --- | --- | --- |
| `sent` | 2xx | nothing |
| `gone` | 404, 410 | delete the subscription |
| `retryable` | 429, 5xx, network error, timeout | retry, after `retryAfterMs` when set |
| `refused` | 400, 401, 403, 413, any other 4xx, a redirect, or a local refusal (`reason`) | do not retry this message |

## Check an endpoint when someone subscribes

```ts
import { checkEndpoint } from '@softistx/web-push';

const result = checkEndpoint(body.subscription.endpoint);
if (!result.ok) throw new Error(result.reason);
```

https only, no credentials, the default port, a named host: no IP address, no
`localhost`, no `.local` / `.internal` name. `send` runs the same check.

## Test

```ts
// Schematic: `notify`, `user` and `requestBody` are your own.
import { createFakeWebPushSender, createTestSubscription } from '@softistx/web-push/testing';

const fake = createFakeWebPushSender();
fake.queue({ kind: 'gone', status: 410 }); // the next send answers "gone"
await notify(fake, user);
expect(fake.sent[0]?.payload).toContain('Order shipped');

// Read what the real sender encrypted:
const browser = await createTestSubscription();
const text = new TextDecoder().decode(await browser.decrypt(requestBody));
```

More in [docs/](./docs/README.md): the [guide](./docs/guide/sending.md), the
[troubleshooting](./docs/troubleshooting.md) page and the [roadmap](./docs/roadmap.md).

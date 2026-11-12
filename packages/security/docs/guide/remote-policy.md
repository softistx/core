# Remote policy

`remotePolicy()` from `@softistx/security/policy/remote` is a
[`PolicySource`](./restricted-profile.md) that pulls signed rules. The guards
accept a source in the next release; until then read `current()` and
`subscribe()` yourself.

## The token

The response body is a compact JWS (a JWT) with:

- header `typ` equal to your `typ` option, and an asymmetric `alg`: RS256,
  PS256, ES256 or EdDSA. HS256 and the other shared-secret algorithms are
  refused;
- `aud` containing your `audience`; `iss` equal to `issuer` when you gave
  `issuer`; `exp` and `nbf` honoured when present;
- `iat`, a positive integer `ver`, and `rules`, the raw rules object. It is
  parsed with the restricted profile, so code and infrastructure sections are
  refused. `schema` is optional and only logged.

Keys come from `jwksUri`, or from the `jwks_uri` of
`${issuer}/.well-known/openid-configuration`, read once.

## Polling and the last good copy

A pull sends `If-None-Match` with the held ETag. A 304 keeps the rules and
resets `age()`. A `ver` lower than the held one is refused; an equal one is a
no-op. Any failure keeps serving the last good rules, calls `onError` and logs;
the timer never throws and is `unref()`ed. Before the first success `current()`
is `null` and `ready` stays pending: decide what your service does meanwhile
(fail closed is the safe default).

## Surviving a restart

```ts
import { filePolicyStore, remotePolicy } from '@softistx/security/policy/remote';

const policy = remotePolicy({ /* ... */ store: filePolicyStore('./policy.json') });
```

With a `store`, the instance reads the saved token and key set at start,
verifies them offline and holds the policy before any network call, then pulls.
After every accepted change it writes the token and the key set that verified
it. A stored copy that has since expired is **accepted** as last known good and
logged as a warning: a publisher outage must not take the service down. A
stored copy that no longer verifies is ignored. Store failures arrive as
`STORE` and never stop serving.

A Redis store is a `PolicyStore` over your own client:

```ts
const store: PolicyStore = {
  read: async () => JSON.parse((await redis.get('policy')) ?? 'null'),
  write: async (value) => void (await redis.set('policy', JSON.stringify(value))),
};
```

## Troubleshooting

Every `RemotePolicyError` has a `code`. See
[Troubleshooting](../troubleshooting.md#remote-policy-errors).

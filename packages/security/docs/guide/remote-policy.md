# Remote policy

> 5.x takes security fixes only; the policy engine continues in `@softistx/limix` ([migration guide](https://github.com/softistx/limix/blob/develop/packages/limix/docs/migrating-from-security.md)).

`remotePolicy()` from `@softistx/security/policy/remote` is a
[`PolicySource`](./restricted-profile.md) that pulls signed rules, and the
guards take it directly ([Using it in the guards](#using-it-in-the-guards)).

## The token

The response body is a compact JWS (a JWT) with:

- header `typ` equal to your `typ` option, and an asymmetric `alg`: RS256,
  PS256, ES256 or EdDSA. HS256 and the other shared-secret algorithms are
  refused, even when the key set advertises an `oct` key;
- `aud` containing your `audience`; `iss` equal to `issuer` whenever you gave
  `issuer`; `exp` (required) and `nbf` honoured;
- `iat`, a positive integer `ver`, and `rules`, the raw rules object. It is
  parsed with the restricted profile, so code and infrastructure sections are
  refused. `schema` is optional and only logged.

Keys come from `jwksUri` when given. Otherwise they come from the `jwks_uri` of
`${issuer}/.well-known/openid-configuration`, read once; that document's
`issuer` must equal yours (a trailing slash does not matter), or the pull
fails with `FETCH_FAILED`. Give both and discovery is skipped while `iss` is
still checked. `url`, `jwksUri` and `issuer` must be `https:`; `http:` is
accepted only for `localhost`, `127.0.0.1` and `::1`.

## Polling and the last good copy

A pull follows no redirect: a 3xx answer fails with `FETCH_FAILED`, so the
bearer `token` never travels to its target. Give `url` its final address.

A pull sends `If-None-Match` with the held ETag. A 304 keeps the rules and
resets `age()`. A `ver` lower than the held one is refused (`STALE_VERSION`).
An equal `ver` keeps the held rules: with identical rules (a re-signing) it
refreshes the held token, ETag and `age()`; with different rules it is refused
as `CLAIMS`. A failed pull keeps
serving the last good rules, calls `onError` and logs (only `EXPIRED`, past
`exp + maxStaleMs`, and a restored copy the live keys refuse withdraw them); the timer never throws
and is `unref()`ed. A pull that takes longer than `timeoutMs` (default 10 s) is
aborted as `FETCH_FAILED`, as is a hung `token()` function or key set fetch
(`timeoutMs` is also the key set fetch timeout), and retried on the next tick.
A policy, key set or discovery response larger than 1 MiB is refused as
`TOO_LARGE` before it is all read.
`stop()` clears the
timer and aborts the in-flight pull: nothing new is held, notified or
written afterwards (a store write already in progress still lands).

```ts
// `log` and `metrics` stand for your own logger and metrics client.
const policy = remotePolicy({
  /* ... */
  onChange: ({ ver, previousVer }) => log.info('rules changed', { ver, previousVer }),
  onError: (e) => metrics.increment('policy_pull_failed', { code: e.code }),
});
setInterval(() => {
  const age = policy.age(); // null until a policy is held
  if (age !== null && age > 10 * 60_000) log.warn('policy is stale', { age });
}, 60_000).unref();
```

## Startup

Before the first success `current()` is `null`, and `ready` stays pending.
It never rejects, so on a first boot with nothing valid to hold (publisher
down, no store) `await policy.ready` can wait forever. Bound it:

```ts
const held = await Promise.race([
  policy.ready.then(() => true),
  new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 15_000)),
]);
if (!held) throw new Error('no policy within 15 s'); // fail closed
```

## Using it in the guards

```ts
import { policyGuard } from '@softistx/security/integrations/hono';
import type { PolicyClaims } from '@softistx/security/policy';
import { applyGraphqlPolicy } from '@softistx/security/policy/graphql';
import { remotePolicy } from '@softistx/security/policy/remote';

const policy = remotePolicy({
  url: 'https://policy.example.com/tenants/acme/rules',
  audience: 'billing-api',
  typ: 'rules+jwt',
  issuer: 'https://policy.example.com',
});

app.use('/api/*', bearerAuth(), policyGuard(policy));
const schema = applyGraphqlPolicy(rawSchema, policy, {
  getClaims: (context) => (context as { claims: PolicyClaims }).claims,
});
```

- **Hot swap.** Each request reads `policy.current()`, an already compiled
  policy: nothing is compiled per request, and a new `ver` applies to the next
  request with no restart.
- **Fail closed.** While `current()` is `null` (before the first pull, after a
  withdrawal, past `maxStaleMs`) REST answers **503** (`errors.service-unavailable`)
  and GraphQL returns an error with `extensions.code` **`SERVICE_UNAVAILABLE`** (`extensions.http.status` 503), whatever
  the path or field, even one a rule would have left open. The handler or
  resolver never runs. The guards never fall back to allow. GraphQL
  introspection (`__schema`, `__type`) stays open: it describes the schema, not
  data.
- **Execution-level resolvers.** Source mode replaces every field's `resolve`,
  so a server that uses a custom `fieldResolver` (or `subscribeFieldResolver`)
  must pass the same one in the options of `applyGraphqlPolicy`.
- **Open subscriptions** are checked again on each event. A refusal (FORBIDDEN,
  SERVICE_UNAVAILABLE) refuses that event only: the stream itself stays open and
  delivers events again once the policy allows them.
- **Mixed versions.** A swap lands between two requests, but one operation reads
  `current()` per field, so it may see two policy versions across its fields
  while a new `ver` swaps in.
- **Logs.** Each withdrawal is logged once (REST and GraphQL), not once per
  request; the next withdrawal logs again after a policy is back.
- **Look-alikes throw.** An object with `current` or `subscribe` that was not
  built with `policySource({ current, subscribe })` is refused at wrap time
  (`not a valid PolicySource: ...`) rather than read as rules, which would
  allow everything.
- **GraphQL wraps every field** in this mode, and every subscription's
  `subscribe`, since a rule can appear later. A field no rule names calls its
  resolver directly (a lookup, no promise); under `unmatched: deny` the
  uncovered `Query`, `Mutation` and `Subscription` root fields are denied. The
  `strict` non-null check needs the rules at wrap time, so it is skipped (and
  `strict: true` logs a warning): a
  denied non-null field cascades to its nearest nullable ancestor.
- **Overhead.** A benchmark resolves a 10 000-node list (30 000 field
  resolutions) through a live `remotePolicy()` and asserts the guarded run stays
  within 3x the unguarded one (measured about 1.2x); the budget is relative so a
  busy machine does not flip it. It is skipped by `bun test src`; run it with
  `SECURITY_BENCH=1 bun test src/policy/graphql/source-guard.bench.spec.ts`.
- Raw rules keep their old behaviour: compiled once at call time, nothing wrapped
  that no rule names.

Bound the first pull if you would rather refuse to start than answer 503 (see
[Startup](#startup)).

## Surviving a restart

```ts
import { filePolicyStore, remotePolicy } from '@softistx/security/policy/remote';

const policy = remotePolicy({ /* ... */ store: filePolicyStore('./policy.json') });
```

With a `store`, the instance reads the saved token and key set at start,
verifies them offline and holds the policy before any network call, then pulls.
After every accepted change it writes the token and the key set that verified
it. `filePolicyStore` writes the file with mode `0600` and holds the signed
token, so keep it where only the service reads it.

**The store is trusted like the code.** It carries its own key set, so anyone
who can write it can mint a copy that verifies against that key set. What
bounds the damage:

- a restored copy is **provisional**: it serves, but sets no version floor and
  is never confirmed by a 304. As soon as the live keys load, it is verified
  against them. If they accept it, it is promoted: its `ver` becomes the floor
  (so a replayed lower `ver` is `STALE_VERSION`). Its stored ETag is forgotten,
  so the first pull after a restart is unconditional. If they
  refuse it, it is dropped (`STORE`) and serving waits for the live token,
  whatever its `ver`;
- until the live keys are reachable, nothing but `trustedKeys` limits a forged
  store: the copy serves unverified. `trustedKeys` (JWK thumbprints) pins which
  keys a stored key set may hold; a stored copy with any other key is ignored
  (`STORE`). Set it when you know the publisher's keys;
- `maxStaleMs` (default 24 h) bounds how far past `exp` a copy is
  served, checked at start and again on every `current()` and failed pull: a
  copy that crosses the bound while the publisher is away is withdrawn
  (`STORE`, subscribers hear `null`) and `current()` is `null`. Up to the bound an expired copy is accepted as last known good and
  logged as a warning, since a publisher outage must not take the service
  down; beyond it the copy is refused (`STORE`) and the service fails closed.
  `Infinity` never refuses. `age()` of a restored copy counts from its `iat`,
  and a stored `iat` in the future is refused.

The `ver` floor comes only from live-verified tokens and survives a withdrawal:
after a copy expires past `maxStaleMs`, an older, still-unexpired token is
refused as `STALE_VERSION`. A stored copy the live keys refused never sets it.

A re-signed token with the same `ver` (a later `exp`) keeps the served rules
but replaces the stored token, so the copy on disk does not expire while the
rules stay unchanged. `store.read()` is bounded by `timeoutMs`; a hung store is
reported as `STORE` and the pull goes on without a copy.

After a withdrawal, a live token at the held floor's `ver` must carry the same
rules as the token that set the floor; other rules at an equal `ver` are refused
as `CLAIMS` (the publisher must bump `ver`).

A stored copy whose token is not yet valid (`nbf`) or no longer verifies is
ignored. Store failures arrive as `STORE` and never stop serving.

A Redis store is a `PolicyStore` over your own client, and is trusted the same
way: restrict who can write the key.

```ts
import type { PolicyStore } from '@softistx/security/policy/remote';

const store: PolicyStore = {
  read: async () => JSON.parse((await redis.get('policy')) ?? 'null'),
  write: async (value) => void (await redis.set('policy', JSON.stringify(value))),
};
```

## Troubleshooting

Every `RemotePolicyError` has a `code`. See
[Troubleshooting](../troubleshooting.md#remote-policy-errors).

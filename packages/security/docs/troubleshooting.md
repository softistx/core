# Troubleshooting

One entry per error, headed by the message as the code throws it.

## `Unrecognized key: "rule"` (a rules document that no longer loads)

**When:** `parseRules`, `loadRulesFromFile`, `policyGuard` or `applyGraphqlPolicy`
throws a Zod `unrecognized_keys` error whose `keys` lists a top-level key of the
document. The thrown message is the issue list as JSON:

```text
[
  {
    "code": "unrecognized_keys",
    "keys": [
      "rule"
    ],
    "path": [],
    "message": "Unrecognized key: \"rule\""
  }
]
```

**Why:** a rules document accepts `global`, `rest` and `graphql` at its top
level, and keys starting with `x-`. Since 5.0.0 any other key throws; before, it
was dropped silently, so `rset:` instead of `rest:` left an empty policy.

**Fix:** rename the typo, or keep an extension block (YAML anchors) under an
`x-` prefix:

```yaml
x-rungs:
  admin: &admin
    authorities: [[ADMIN]]
rest:
  /users:
    GET: *admin
```

See [Migrating to 5.0](./guide/migrating-to-5.md#unknown-top-level-keys-throw).

## `Policy: <rule> declares a `relations` check, but no relation checker was supplied. Pass one ...`

**When:** a rule carries `relations` and `evaluateRest` / `evaluateGraphql` ran
without `checkRelations`, or `policyGuard` / `applyGraphqlPolicy` was given no
`permissions` provider (or one that returns no `checkRelations`).

**Why:** a relation question with nobody to ask never allows; it throws.

**Fix:**

```ts
import { oryRelations } from '@softistx/security/integrations/hono/ory';

app.use('/api/*', policyGuard(rules, { permissions: oryRelations() }));
```

For another backend, return `{ subject, checkRelations }` from your own provider.

## `Policy: <rule> declares a `keto` check, but no permission evaluator was supplied. ...`

**When:** a rule carries `keto` and the provider supplies neither
`evaluatePermissions` nor `checkRelations`.

**Fix:** use `oryRelations()` (or its old name `ketoPermissions()`), which
supplies both.

## `policyGuard: a rule carries a `keto` check, but oryChecks(ory) is not mounted on this app`

**When:** `oryRelations()` runs on a route whose rule has a `keto` or
`relations` term, and `ctx.get('ketoChecks')` is empty. The same loader serves
both terms.

**Fix:** mount `oryChecks(ory)` before the guard.

## `applyGraphqlPolicy: a rule carries a `keto` check, but useKetoChecks(ory) is not registered on this server`

**When:** the GraphQL twin of the previous entry.

**Fix:** register `useKetoChecks(ory)` before serving the policed schema.

## `Policy: the relation checker answered N for M queries — it must return one boolean per query, in order`

**When:** a custom `checkRelations` returned an array of a different length
from its `queries`.

**Fix:** return `queries.map(...)`, one boolean per query, in order.

## `Policy: relation term "<ns>#<relation>" resolved no object id from "<path>"` / `... read "<path>", which resolved no object id`

**When:** a term's `id` path (`json.folderId`, `query.x`, `args.id`) resolved
nothing in this request.

**Why:** a term naming no object is a wiring mistake; answering `false` would
turn it into a quiet 404. It throws only when the walk reaches the term: a
later alternative's missing path does not turn an earlier pass into an error.

**Fix:** correct the path, or make the caller send the field.

## A `permissions` rule refuses a caller who has the scope

**Why:** the token carries a `permissions` claim that lacks the permission. A
permission holds when it is in `scope` and, when the claim is an array, also in
it. A malformed claim (a string, an object) holds nothing.

**Fix:** grant the permission in the claim, or drop the claim.

## `coverage: operation "<x>" is neither "METHOD /path" nor "Type.field"`

**When:** an operation passed to `coverage()` has another shape, such as
`/things` with no method or `Query:me`.

**Fix:** write REST operations as `GET /things/{id}` (a method, a space, a path
starting with `/`) and GraphQL ones as `Query.me`. `graphqlOperations()` returns
GraphQL ones. `openapiOperations()` (from `@softistx/security/policy`) returns
`OperationRef[]`, so map it:

```ts
const operations = openapiOperations(doc.paths).map((o) => `${o.method} ${o.path}`);
```

## A GraphQL refusal says `errors.forbidden`, not why the rule refused

**When:** since 5.0.0, a field `applyGraphqlPolicy` refuses answers its i18n
key (`errors.forbidden`, `errors.unauthenticated`, the rule's `message`) with
only `extensions.code`, where it used to answer the rule's reason as the
`FORBIDDEN` message and in `extensions.reason`.

**Why:** a `GraphQLError` thrown on purpose passes `createMaskError`
unchanged, so the reason (which authorities or expression failed) reached
every client. It now matches the Hono guard: the reason is for the logs.

**Fix:** read the reason in the guard's `logger`, or in `debugMessage` in
development:

```ts
applyGraphqlPolicy(schema, rules, { getClaims, logger });
createYoga({
  schema,
  maskedErrors: {
    maskError: createMaskError(translate),
    isDev: process.env.NODE_ENV === 'development',
  },
});
```

A client that matched on the reason text matches `extensions.code` instead.

## No rule matched Type.field, and `global.unmatched` is deny

**When:** a request to a `Query`, `Mutation` or `Subscription` field answers
`FORBIDDEN` (or `UNAUTHENTICATED` for an anonymous caller), and this line is in
the guard's `logger` (or the error's `debugMessage` in development).
Typically right after turning on `global.unmatched: deny`. A subscription gets
it as `errors` from `subscribe()` with no async iterator: it is refused before
anything is subscribed to.

**Why:** since 4.6.0 `deny` applies to every root field no rule names, with or
without a `graphql:` block. Before, a document with both failed to compile.

**Fix:** name the field under `graphql:`, or run `coverage()` over
`graphqlOperations(schema)` to list every field the file leaves out.

## ``Rule GET /x: `expression` is not allowed in the restricted profile``

**When:** `parseRules(raw, { profile: 'restricted' })` or
`staticPolicySource(raw, { profile: 'restricted' })` met a rule term other than
`public`, `authenticated`, `permissions` and `relations`. The path reads
`Rule GET /x` for REST and `Rule Query.me` for GraphQL; the term may be
`expression`, `authorities`, `keto`, `cors`, `rateLimit` or an unknown key.
All refusals are listed, one per line, in a `RestrictedRulesError`
(`violations`).

**Why:** `expression` runs code, `authorities` and `keto` are the older
spellings, and `cors` / `rateLimit` configure infrastructure.

**Fix:** use `permissions` or `relations`, or parse with the default profile if
you trust the document.

## ``Rule GET /x: `relations[0].expression` is not allowed in the restricted profile``

**When:** a `relations` check, or a term of its `require`, carries a key other
than `require`, `onDeny`, `message` (check) or `namespace`, `relation`, `id`
(term).

**Fix:** remove the key.

## ``global.cors is not allowed in the restricted profile``

**When:** `global` carries `providers`, `cors`, `rateLimit` or another key than
`basePath` and `unmatched` (the message names it: `global.providers ...`).

**Fix:** remove it; configure it in the service instead.

## ``Section `extra` is not allowed in the restricted profile``

**When:** the document has a top-level key other than `global`, `rest` and
`graphql`.

**Fix:** remove it.

## ``global.unmatched: only `deny` is allowed in the restricted profile (it is forced to `deny` when absent)``

**When:** the document says `global.unmatched: allow`.

**Why:** a restricted document is exhaustive; what it does not name is refused.

**Fix:** drop the line, or set `deny`.

## ``rest: `__proto__` is a reserved name and is not allowed in the restricted profile``

**When:** a path, method, GraphQL type or field, term or section is named
`__proto__`, `constructor` or `prototype` (the prefix names where: `Document`,
`rest`, `rest /x`, `graphql Query`, `global`, `Rule GET /x`).

**Why:** such a key is silently dropped by object handling, so the rule would
vanish without a trace.

**Fix:** rename the path or field; none of them is a real route or field name.

## ``rest./x.GET.permissions: <message>``

**When:** the document passed the refusal pass but fails the schema: an
unknown HTTP method, or a malformed value for an allowed term. Each line is
`<dotted path>: <schema message>`, `(document)` for the root, in a
`RestrictedRulesError`.

**Fix:** correct the value at that path. The default profile throws a
`ZodError` for the same mistake; the restricted one maps it so a caller
handles one error type.

## A request answers 503 `errors.service-unavailable`, or GraphQL says `SERVICE_UNAVAILABLE`

**When:** a guard was given a `PolicySource` (`remotePolicy()`) that holds no
policy: before its first successful pull, after the held copy passed
`exp + maxStaleMs`, or after the live keys refused a restored copy. Every path
and field is refused, including ones a rule would leave open (GraphQL
introspection stays open: it describes the schema, not data).
**Why:** the guards fail closed; they never allow for lack of a policy.
**Fix:** look at `onError` for the `code` of the failing pull
([Remote policy errors](#remote-policy-errors)), restore the publisher or its
keys, or give the instance a `store` so a restart serves the last good copy.
If GraphQL fields stop using your own `fieldResolver` after switching to a
source, pass it in the options: source mode replaces every field's `resolve`.
`policy.current()` is `null` while it lasts; the guards recover on their own
with the next accepted pull.

## Remote policy errors

`remotePolicy()` reports every failure through `onError` as a
`RemotePolicyError` with a `code`. A failed pull keeps the last good rules
serving. Two cases withdraw them: `EXPIRED` (the held copy is past its expiry
beyond `maxStaleMs`) and a restored copy the live keys refuse (`STORE`);
`current()` is then `null` and the guards answer 503 until a pull succeeds.

**Retired keys.** A held copy signed by a key the publisher has since retired
stays served until a pull brings a token signed by a live key (a 304 keeps it,
unchecked), or until `exp + maxStaleMs`. A stored copy restored at restart is
different: the live keys check it before the first pull and drop it when they
refuse it (reported as `STORE`). To drop a held copy sooner, lower
`maxStaleMs` or restart with a `store`.

### `FETCH_FAILED`

**When:** the network failed, a pull took longer than `timeoutMs`, the
`token` function threw or hung, the key set fetch timed out or was malformed,
or discovery of `jwks_uri` failed (including a discovered `jwks_uri` that is
plain http, or a document naming another `issuer`). **Fix:** check `url`, the
`token` function (it must settle within `timeoutMs`) and, with `issuer`,
`${issuer}/.well-known/openid-configuration`; raise `timeoutMs` for a slow
publisher. It retries on the next tick.

### `HTTP_STATUS`

**When:** the publisher answered something other than 200 or 304 (`401` for a
bad token, `404` for a wrong `url`, `5xx` for an outage), or answered 304 to a
request that sent no `If-None-Match`; a 304 then confirms nothing. **Fix:**
correct the `token` or `url`; the message names the status.

### `SIGNATURE`

**When:** the body is not a valid compact JWS, the signature does not verify,
the key is not in the key set, or the `alg` is not RS256, PS256, ES256 or
EdDSA (HS256 is refused). A token without `kid` against a key set with several fitting keys (a
rotation) is tried against each key; it is `SIGNATURE` only when none verifies,
so put a `kid` on the publisher's tokens. **Fix:** make the publisher sign with an asymmetric
key published at `jwksUri`.

### `CLAIMS`

**When:** `typ`, `aud` or `iss` differ from your options, the token is
expired or not yet valid, or `ver`, `iat`, `exp` or `rules` is missing or
malformed, or an equal `ver` arrives with different rules, also right after a withdrawal
(bump `ver`).
**Fix:** align `typ`, `audience` and `issuer` with the publisher; check both
clocks.

### `the held policy is <n>s past its expiry, beyond maxStaleMs: withdrawn`

**Code:** `EXPIRED`. **When:** the held copy (live or restored) is older than
`exp + maxStaleMs`, usually because the publisher has been unreachable.
Subscribers hear `null` and the guards answer 503. **Fix:** restore the
publisher; raise `maxStaleMs` if an outage may legitimately outlast it. The
guards recover on the next accepted pull.

### `<what> is larger than 1048576 bytes`

**Code:** `TOO_LARGE`. **When:** the policy response, the key set or the
discovery document exceeds 1 MiB. **Fix:** shrink the published document;
check `url` does not point at something else.

### `STALE_VERSION`

**When:** the token's `ver` is lower than the held one (a rollback or a stale
cache). **Fix:** none needed; publish a higher `ver` to change the rules.

### `RULES_REFUSED`

**When:** `rules` fail the restricted profile (`expression`, `keto`, `cors`...).
The message lists the violations as in the sections above. **Fix:** correct the
published document.

### `STORE`

**When:** the `PolicyStore` failed to read or write, or hung past `timeoutMs`;
the stored copy no longer verifies, is refused by the live keys once they load
(it is then dropped and subscribers hear `null`), is not yet valid (`nbf`), holds a key outside `trustedKeys`, or is
further past its expiry than `maxStaleMs`; or the store file is malformed. A
malformed `filePolicyStore` file reads `<path> is not a stored policy`, or the
JSON parse error. **Fix:** check the path or client and the file's content
(delete it to start clean); raise `maxStaleMs` if an outage legitimately
outlasts it. A store failure leaves the serving copy alone; a copy dropped
for the live keys or for `maxStaleMs` (also checked while serving) is gone, and
`current()` is `null` until a pull succeeds. The next accepted change rewrites
the stored copy.

### `remotePolicy: give `jwksUri`, `issuer`, or both`

**When:** the constructor got neither. It throws a `RemotePolicyConfigError` (a `TypeError`). **Fix:** pass
`jwksUri`, or `issuer` to discover it.

### `remotePolicy: `url` must be https (http only for localhost, 127.0.0.1 or ::1), got <protocol>//<host>`

**When:** `url`, `jwksUri` or `issuer` is `http:` on another host. It throws a
`RemotePolicyConfigError` at construction. **Fix:** use `https:`; for local development use
`localhost`, `127.0.0.1` or `::1`.

### `remotePolicy: `timeoutMs` must be an integer from 1 to 2147483647, got <value>`

**When:** `timeoutMs` is NaN, zero, negative, fractional, infinite or above
2147483647 (the largest timer delay; the key library also rejects a fractional
timeout). It throws a `RemotePolicyConfigError` at construction, not a hung
timer later. **Fix:** pass a whole number of milliseconds in range.

### `remotePolicy: `intervalMs` must be an integer from 1 to 2147483647, got <value>`

**When:** the same rule for `intervalMs`. **Fix:** pass a whole number of
milliseconds in range.

### `remotePolicy: `maxStaleMs` must be a number above 0 (or Infinity), got <value>`

**When:** `maxStaleMs` is NaN, zero, negative or not a number; `Infinity` is
allowed and never refuses a stored copy. It throws a `RemotePolicyConfigError`.
**Fix:** pass a positive number of milliseconds, or `Infinity`.

## `policySource: `current` and `subscribe` must both be functions`

**When:** `policySource(impl)` got an `impl` whose `current` or `subscribe` is
missing or not a function. It throws a `TypeError` at construction, not at the
first request. **Fix:** pass `{ current, subscribe }` (a class instance works:
both are bound to it).

## `not a valid PolicySource: build it with `policySource({ current, subscribe })` ...`

**When:** `policyGuard` or `applyGraphqlPolicy` got an object that has
`current` or `subscribe` (or the source brand) but is not a valid source, such
as a class instance without `policySource()`. It throws a `TypeError` at wrap
time instead of reading the object as rules, which would allow everything.
**Fix:** wrap it: `policySource({ current, subscribe })`.

## The guard logs nothing (no `Policy DENY: …` lines)

**When:** `policyGuard` or `applyGraphqlPolicy` runs, refuses or allows, and
no decision or outage line reaches your logs.

**Why:** since 5.0.0 the default logger is a no-op; the package no longer
writes to a shared logger of its own.

**Fix:** pass one; any object with `info`, `warn` and `error` fits:

```ts
import type { PolicyLogger } from '@softistx/security/policy';

const logger: PolicyLogger = console;
app.use('/api/*', policyGuard(rawRules, { logger }));
const schema = applyGraphqlPolicy(rawSchema, rawRules, { getClaims, logger });
```

## A refusal answers 500, or a plain-text body

**When:** a request `policyGuard` refuses answers 500, or answers 401/403/404/503
with `errors.forbidden` (the bare `messageKey`) as text instead of your JSON
error body.

**Why:** the guard throws a `PolicyRefusal`, an `HTTPException`. With no
`app.onError`, Hono's default answers its status with its message as text. A
500 means your `onError` does not recognise it and treats it as an unknown
error (for instance it still matches only `CustomException`).

**Fix:** recognise it in your error handler:

```ts
import { PolicyRefusal } from '@softistx/security/integrations/hono';

app.onError((err, c) =>
  PolicyRefusal.is(err)
    ? c.json({ message: err.messageKey, code: err.errorCode }, err.status)
    : c.json({ message: 'errors.internal' }, 500),
);
```

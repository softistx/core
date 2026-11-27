# @softistx/security

A YAML/JSON rules engine for REST and GraphQL. The core (`policy`) is
framework-agnostic; Hono and GraphQL glue live on their own subpaths so a
REST-only consumer never pulls `graphql`.

**The policy engine continues in limix.** `@softistx/security` 5 takes security fixes only. New work on rules goes to [`@softistx/limix`](https://github.com/softistx/limix/blob/develop/packages/limix/README.md), with [`@softistx/limix-graxia`](https://github.com/softistx/limix/blob/develop/packages/limix-graxia/README.md) for GraphQL and [`@softistx/limix-alxia`](https://github.com/softistx/limix/blob/develop/packages/limix-alxia/README.md) for alxia. The [migration guide](https://github.com/softistx/limix/blob/develop/packages/limix/docs/migrating-from-security.md) gives each change with the 5.x code and the limix code, and a Hono recipe. Unlike `@softistx/security`, limix is on npmjs with restricted access: installing it needs a token that can read the `@softistx` scope. `@softistx/security/gateway` has no limix counterpart yet and stays here.

Upgrading from 4.x? See [Migrating to 5.0](./docs/guide/migrating-to-5.md).

## Install

`@softistx/security` is public on npmjs; a registry that proxies npmjs keeps working.

```bash
bun add @softistx/security
```

It depends on no other `@softistx/*` package. Add `hono` when you import
`…/integrations/hono` and `@nxgt/ory-sdk` when you import an `…/ory` or
`…/keto` subpath; both are optional peers. A GraphQL app installs `graphql`
itself (16.9+ or 17), also an optional peer, needed by every GraphQL subpath
(`…/policy/graphql`, `…/policy/coverage`, and `…/integrations/graphql/*` for
its types).

TypeScript is a peer:
`^6.0.3 || ^7.0.0`, the same range in every `@softistx/*` package, so the set
installs with either.

## Subpaths

| Subpath | What is in it |
| --- | --- |
| `@softistx/security` | re-exports `./policy` — `import { evaluateRest } from '@softistx/security'` is the same as `…/policy` |
| `@softistx/security/policy` | parse, compile, `evaluateRest` / `evaluateGraphql` |
| `@softistx/security/policy/graphql` | `applyGraphqlPolicy` and its options (`GuardOptions`: `getClaims`, `permissions`, `logger`; plus `strict`, `fieldResolver`, `subscribeFieldResolver`) — wrap a schema's resolvers and subscriptions; takes raw rules or a `PolicySource` |
| `@softistx/security/policy/coverage` | `coverage`, `graphqlOperations` — which operations the rules name; no Bun, runs in a browser or an edge runtime |
| `@softistx/security/policy/remote` | `remotePolicy`, `filePolicyStore`, `RemotePolicyError`, `RemotePolicyConfigError`, `PolicyStore`, `StoredPolicy` and the option types — a `PolicySource` that pulls signed rules; the only subpath that loads `jose` |
| `@softistx/security/integrations/hono` | `policyGuard` (options `getClaims`, `permissions`, `logger`), `PolicyRefusal` — what it throws, `POLICY_CLAIMS_KEY` — where it reads the claims; takes raw rules or a `PolicySource`; needs the optional `hono` peer |
| `@softistx/security/integrations/ory` | `claimsFromOryPrincipal` — the one mapper |
| `@softistx/security/integrations/hono/ory` | `oryRelations()` for REST — the `relations` and `keto` backend |
| `@softistx/security/integrations/graphql/ory` | `oryRelations()` for GraphQL |
| `@softistx/security/integrations/hono/keto` | `ketoPermissions()` for REST — `oryRelations()` under its old name |
| `@softistx/security/integrations/graphql/keto` | `ketoPermissions()` for GraphQL — likewise |
| `@softistx/security/gateway` | `gatewaySecret` — which gateway may name the caller |

The JSON Schema ships in `schema/rules.schema.json` (named in `files`). Point a
`$schema` pragma at `node_modules/@softistx/security/schema/rules.schema.json` from
a consumer's `rules.yaml`. Run `bun run schema:gen` after changing
`rules.schema.ts` to regenerate it.

## Policy engine (`@softistx/security/policy`)

```ts
import { loadRulesFromEnv, evaluateRest } from '@softistx/security/policy';

const policy = await loadRulesFromEnv({
	envVar: 'RULES_FILE',
	fallbackPath: 'rules.yaml',
});

const result = await evaluateRest(policy, {
	type: 'rest',
	method: 'GET',
	path: '/users/123',
	claims: { sub: 'user-1', authorities: ['ADMIN'] },
});
// result.decision: 'ALLOW' | 'DENY' | 'NOT_APPLICABLE' | 'UNAUTHENTICATED'
```

Reads the file at `RULES_FILE` (or `rules.yaml`, relative to the process
working directory), validates it, and precompiles it — once at startup. Ops
can change the file and restart, without a rebuild.

**Both evaluators are `async` since 3.0.0**, because a rule may carry a `keto`
term and that is a remote question.

`loadRulesFromEnv` / `loadRulesFromFile` wrap `parseRules(raw)` (itself
`compilePolicy(RulesSchema.parse(raw))`) — use `parseRules` if you already
have the raw document. Each also has a `loadRaw*` counterpart that validates
but does not compile, for callers such as `policyGuard` / `applyGraphqlPolicy`
that compile internally.

Most Hono services never call the evaluator themselves:
`policyGuard` from `@softistx/security/integrations/hono` wraps it.

### Rules document

A document's top level holds `global`, `rest` and `graphql`; any other key
throws, naming it. Keys starting with `x-` are the exception: they hold YAML
anchors and are dropped from the parsed result. The restricted profile
(`remotePolicy`, `parseRules(raw, { profile: 'restricted' })`) still refuses
them: a signed document is JSON and has no anchors.

```yaml
x-rungs:
  admin: &admin
    authorities: [[ADMIN]]
rest:
  /users:
    GET: *admin
```

REST rules are keyed by path pattern first, then by HTTP method
(`rest./users/:id.GET`, not `rest.GET./users/:id`) — mirroring the OpenAPI
`paths` object. Path patterns are an open dictionary; each path's methods are
explicit properties (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`,
`OPTIONS`, `CONNECT`, `TRACE`, `QUERY`), which is what lets editors
autocomplete method names.

GraphQL rules are keyed by type name first, then field name: `Query`,
`Mutation`, and `Subscription` are explicit; any other GraphQL object type is
also accepted (`User`, `Employee`) so rules can target fields on returned
types, not just root operations. A typo'd root type (`Qeury`) cannot be caught
at parse time — it is indistinguishable from a legitimate custom type.

Within a path's method map (or a GraphQL type's field list), matching is
first-match-wins in document order — more specific literal patterns must be
declared before overlapping `:param` ones.

**A HEAD request faces what a GET would, plus its own HEAD rule when one
matches.** Servers answer HEAD by running the GET route (Hono does), so a file
that names only `GET` covers HEAD too. A `HEAD` entry can only add to that —
`HEAD: { public: true }` beside an authenticated `GET` still refuses an
anonymous HEAD. On a path with no GET rule, the GET side is what
`global.unmatched` says of it: open by default, so the HEAD rule decides; but
refused under `unmatched: deny`, whatever the HEAD rule says. No other method
borrows another's rules. `evaluateRest` makes this decision, so
`policyGuard`, a dry run and `unnamedOperations` all agree on it.

**There is no any-method entry**: each method is named explicitly. A route
that answers every method (`app.all('/doc', …)`), or a method the schema
cannot name (`PURGE`, say), is closed by `global.unmatched: deny`, not by
naming methods — see below.

**Declarative-only fields:** `global.rateLimit`, `global.cors`,
`global.providers`, and the per-rule `cors` / `rateLimit` overrides validate
and round-trip, but no evaluator in this package reads them. Real CORS and
rate-limiting still live in each app's own middleware. Treat them as reserved, not live
configuration.

**`expression.value` is an arbitrary JS string**, so JSON Schema cannot offer
real completion of `claims.` → `roles` / `scope`. It carries a curated
`examples` array that `vscode-yaml` surfaces as value-choice suggestions.

### Per-object permissions: `keto`

`authorities` asks what the caller *carries*. It cannot ask what an Ory-native
API needs to know — **may this caller `view` `Bookmark:b1`**. That is what
`keto` adds, in the same grammar as `ketoCheck()`:

```yaml
rest:
  /bookmarks/:id:
    GET:
      keto:
        - permissions: [[{ namespace: Bookmark, permit: view, id: param.id }]]
          message: bookmarks.errors.not-found
    PATCH:
      keto:
        - permissions: [[{ namespace: Bookmark, permit: view, id: param.id }]]
          message: bookmarks.errors.not-found
        - permissions: [[{ namespace: Bookmark, permit: edit, id: param.id }]]
          onDeny: FORBIDDEN
```

The GraphQL half reads the same, on a field instead of a route:

```yaml
graphql:
  Mutation:
    updateNote:
      keto:
        - permissions: [[{ namespace: Note, permit: view, id: args.id }]]
          message: notes.errors.not-found
        - permissions: [[{ namespace: Note, permit: edit, id: args.id }]]
          onDeny: FORBIDDEN
```

A `keto` list is evaluated **last** — after the authentication floor,
`authorities` and `expression`, all of which are local and synchronous.

The two nestings in a rule are **opposite**, and deliberately so:

| field | outer list | inner list | grammar shared with |
| --- | --- | --- | --- |
| `authorities` | AND | OR | — (this package only) |
| `keto[].permissions` | **OR** | **AND** | `ketoCheck()`, `@policy` |

Aligning them would silently change what an existing `authorities` line means.
They do not get confused in practice: an authority is a **string**, a
permission term is an **object**, and the schema refuses one where the other
belongs.

The schema refuses outright, at parse time, with a message that names the key:

- `permissions: []` — a disjunction satisfied by nothing, admits nobody
- `permissions: [[]]` — a conjunction over no terms is vacuously true, **admits
  everyone** while reading like "no permission needed"

REST `id` must be `param.<name>`, `query.<name>` or `json.<path>`.
`args.` / `source.` are the GraphQL grammar and are rejected on REST.

**`param.` reads the pattern in the rules file, not the app's route.** A file
that says `/bookmarks/:bookmarkId` does not give you `param.id`, however the
Hono route is spelled — and when a `ketoCheck()` on the same route says
`param.id`, that is exactly how the two rails come to disagree in silence.

**Two id grammars, declared per transport.** REST reads `param.` / `query.` /
`json.`; GraphQL reads `args.` / `source.` — `source.` being how a field on a
returned type names its object (`User.email` guarded by `source.id`). Written
once on a shared entry, either spelling would be accepted on either side,
autocompleted, and then resolve nothing at request time. Rule entries on both
sides are `.strict()`, so the wrong grammar fails at startup naming itself.

Everything else is identical and shared in code: `evaluateKetoRungs` walks the
rungs, short-circuits and maps the denials for both evaluators.

### Named permissions: `permissions` (DNF)

`authorities` is a union of claims; `permissions` asks for **named permissions
as alternatives**. The outer list is OR, each inner list is AND:

```yaml
rest:
  /documents/:id:
    PUT:
      permissions: [[documents:write], [documents:admin, audit:read]]
```

reads "`documents:write`, or `documents:admin` and `audit:read` together". A
permission **holds** when it is a token of `claims.scope` **and**, when the
caller carries a `claims.permissions` array, also in that array: the scope is
what the token was granted, the claim what the caller still holds. No
`permissions` claim means the scope decides alone; an empty one holds nothing.
`authorities` and `roles` are not read. It is checked right after
`authorities`, by both evaluators, and `permissions: []` / `[[]]` are refused
at parse time. The check itself is `checkPermissions(rule, claims)`, exported
from `@softistx/security/policy` beside `checkAuthorities`. It takes literal
names: `$domain` is **not** substituted in `permissions`. See
[the guide](./docs/guide/permissions-and-relations.md).

### Backend-neutral relations: `relations`

`relations` is `keto` with neutral names: `require` for `permissions`,
`relation` for `permit`. The grammar (outer OR, inner AND), the `id` paths, the
denials (`onDeny`, `message`) and the order (after `expression`) are the same,
and `keto` stays parsed as an alias that gives **the same decisions**:

```yaml
rest:
  /bookmarks/:id:
    PATCH:
      relations:
        - require: [[{ namespace: Bookmark, relation: view, id: param.id }]]
          message: bookmarks.errors.not-found
        - require: [[{ namespace: Bookmark, relation: edit, id: param.id }]]
          onDeny: FORBIDDEN
```

The backend is a `RelationChecker` the guard is given, called **once per
rung** with every query of that rung:

```ts
type RelationChecker = (queries: RelationQuery[]) => Promise<boolean[]>;
interface RelationQuery { namespace: string; object: string; relation: string; subject: PolicySubject }
```

`RelationTerm`, `RelationQuery` and `RelationChecker` are exported from
`@softistx/security/policy`.

It returns one boolean per query, in order (a different count throws). A term
whose `id` resolves to a list yields one query per element, all of which must
hold. `oryRelations()` (below) is the Ory implementation; pass your own
`checkRelations` to use another backend.

### A path no rule names is open

`NOT_APPLICABLE` means open, and adding `keto` terms does not change that. A
file that decides per object *looks* more complete than it is. Mount the guard
on a prefix (`app.use('/api/*', …)`), never per route, and keep whatever
answers the authentication floor.

`global.unmatched: deny` closes it: an unnamed path is refused where it would
have passed, 401 for an anonymous caller and 403 otherwise — the same ladder a
matched rule applies. The decision is taken in `evaluateRest`, not in each
guard, so `policyGuard` and a dry-run `POST /evaluate` cannot disagree.

Turn it on only when the file is exhaustive. `unnamedOperations` is how you
know:

```ts
import { loadRawRulesFromFile, parseRules, unnamedOperations } from '@softistx/security/policy';

const policy = parseRules(await loadRawRulesFromFile('rules.yaml'));
expect(unnamedOperations(policy, app.routes, { mountedOn: '/api' })).toEqual([]);
```

Feed it **the app's own route table** where there is one: it is the mounted
surface, which is what the guard will actually be asked about. An OpenAPI
document is the fallback (`openapiOperations(doc.paths, { prefix: '/api' })`)
and it is strictly weaker — a service that mounts three routes it does not
document reports them as no concern at all.

It asks the compiled matchers directly — "does any rule name this operation",
not "would it allow this caller" — so there are no claims to invent, no Keto
evaluator to stub and no expression to run. It collapses duplicates, skips
wildcard mounts and anything outside `mountedOn`, and catches a **method** the
file forgot on a path it does name.

An `ALL` route on an exact path (`app.all('/api/doc', …)`) is reported unless
every method the schema knows is named for that path: any method left out
reaches the handler with no rule. `app.use('/api/doc', mw)` registers as `ALL`
too; it is skipped when its handler takes `next` (Hono's own middleware test,
through any `app.route()` wrapping) and a later route has the same path. The
limit: a middleware that itself answers some methods and passes the others on
to a later GET looks like any other middleware, and its answering methods are
not reported. Methods the schema cannot name never appear as gaps either, so
for any-method routes and for those methods, prefer `global.unmatched: deny`.

**`unmatched: deny` on GraphQL.** With `global.unmatched: deny`, with or
without a `graphql:` block, `applyGraphqlPolicy` refuses every root field of `Query`, `Mutation` and
`Subscription` that no rule names, the way `evaluateRest` refuses an unnamed
path: `UNAUTHENTICATED` for an anonymous caller, `FORBIDDEN` otherwise. Fields
of other types are never wrapped without a rule — `Note.title` stays open — so
a document names its root fields, not the whole schema. Before 4.6.0
`compilePolicy` **threw** on that combination; it now compiles. See
[Coverage](#coverage-softistxsecuritypolicycoverage) for how to know the file
names every root field.

### Restricted profile and `PolicySource`

A rules document that arrives from elsewhere must not carry code or configure
the service. `parseRules(raw, { profile: 'restricted' })` (options type
`ParseRulesOptions`) accepts only `public`, `authenticated`, `permissions` and
`relations` (with `onDeny` / `message`) and forces `global.unmatched` to
`deny`. It refuses `expression`, `authorities`, `keto` (use `relations`),
`cors`, `rateLimit`, `global.providers`, reserved names (`__proto__`,
`constructor`, `prototype`) and any unknown key. Every refusal, and every
schema failure, is one `RestrictedRulesError` whose `violations` lists them:

```ts
import { parseRules, RestrictedRulesError } from '@softistx/security/policy';

try {
  parseRules(raw, { profile: 'restricted' });
} catch (e) {
  if (e instanceof RestrictedRulesError) console.error(e.violations);
  else throw e;
}
```

`RestrictedRulesSchema` is the same grammar as a Zod schema (`RestrictedRules`
its type); `assertRestrictedRules(raw)` runs only the refusal pass. More in the
[restricted profile guide](./docs/guide/restricted-profile.md).

A `PolicySource` is where a guard reads its compiled policy from:

- `current()` returns the `CompiledPolicy`, or `null` before the first policy.
- `subscribe(listener)` calls `listener(policy)` with each new `CompiledPolicy`,
  and with `null` when the source withdraws its policy; it returns an
  unsubscribe function. `current()` is authoritative.
- `isPolicySource(value)` tells a source from raw rules.
- `staticPolicySource(raw, options?)` is the fixed one (`StaticPolicySourceOptions`:
  `{ profile?: 'restricted' }`); `subscribe` never fires.
- `policySource(impl)` brands your own implementation.

```ts
import { parseRules, policySource, staticPolicySource } from '@softistx/security/policy';
import type { CompiledPolicy } from '@softistx/security/policy';

const fixed = staticPolicySource(
  { rest: { '/me': { GET: { authenticated: true } } } },
  { profile: 'restricted' },
);

// A custom source: a policy you replace yourself.
let policy: CompiledPolicy | null = null;
const listeners = new Set<(p: CompiledPolicy | null) => void>();
const custom = policySource({
  current: () => policy,
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
});
function replace(raw: unknown) {
  policy = parseRules(raw, { profile: 'restricted' });
  for (const l of listeners) l(policy);
}
```

`policyGuard` and `applyGraphqlPolicy` accept a source in place of raw rules (see
[Remote rules](#remote-rules-softistxsecuritypolicyremote)).

## Remote rules (`@softistx/security/policy/remote`)

`remotePolicy()` is a `PolicySource` that pulls the rules from a URL as a signed
compact JWS, verifies them with the publisher's public keys and keeps the last
good copy; hand it straight to the guards (below). Only this subpath loads `jose`.
It exports `remotePolicy`, `filePolicyStore`, `RemotePolicyError`, `RemotePolicyConfigError` (a `TypeError` thrown at construction for a bad option) and the types
`RemotePolicy`, `RemotePolicyOptions`, `RemotePolicyErrorCode`, `RemotePolicyLogger`,
`PolicyStore` and `StoredPolicy`.

```ts
import { remotePolicy, filePolicyStore } from '@softistx/security/policy/remote';

// `log` stands for your own logger.
const policy = remotePolicy({
  url: 'https://policy.example.com/tenants/acme/rules',
  audience: 'billing-api',
  typ: 'rules+jwt',
  issuer: 'https://policy.example.com', // or jwksUri: '.../jwks'
  token: () => process.env.POLICY_TOKEN ?? '',
  store: filePolicyStore('/var/lib/billing/policy.json'),
  onChange: ({ ver, previousVer }) => log.info('rules', { ver, previousVer }),
  onError: (e) => log.warn('policy pull failed', { code: e.code, message: e.message }),
});

policy.current(); // CompiledPolicy | null, null until a policy is held
policy.subscribe((next) => {}); // on every change; null when withdrawn
policy.age(); // ms since the held copy was last verified or confirmed, or null
```

`ready` resolves once a policy is held and **never rejects**, but on a first
boot with nothing valid to hold it never resolves: wrap it in a timeout (see
the [guide](./docs/guide/remote-policy.md#startup)).

| Option | Meaning |
| --- | --- |
| `url`, `audience`, `typ` | where to pull (https; http only for localhost, 127.0.0.1, ::1), the required `aud`, the required `typ` header |
| `jwksUri` / `issuer` | at least one; a discovered `jwks_uri` must be https too. `iss` must equal `issuer` whenever it is given. Without `jwksUri`, `jwks_uri` is discovered once from `/.well-known/openid-configuration`, whose `issuer` must match |
| `token` | a string, or a function called on each pull, sent as `Authorization: Bearer` |
| `intervalMs` | poll period, default `60000`; an integer up to 2147483647 |
| `timeoutMs` | aborts a pull, a `token()` call, discovery or a key set fetch that takes longer, and bounds the start-up `store.read()`; default `10000`, an integer up to 2147483647. A policy, key set or discovery response over 1 MiB is refused as `TOO_LARGE` |
| `store` | a `PolicyStore` (`read`, `write`) that survives restarts; `filePolicyStore(path)` writes atomically. Trust it like the code |
| `trustedKeys` | JWK thumbprints a stored key set may hold; any other key and the stored copy is ignored |
| `maxStaleMs` | how long past `exp` a stored copy is still served, default 24 h; `Infinity` never refuses |
| `logger` | a `PolicyLogger` (`{ info, warn, error }`; `import type { PolicyLogger } from '@softistx/security/policy'`); logs nothing by default |
| `onChange`, `onError` | `({ ver, previousVer })` after the subscribers; `(RemotePolicyError)` on every failed pull |
| `fetch`, `now` | injectable, for tests |

The result adds `ready`, `refresh()` (true when the rules changed), `stop()`
(aborts the in-flight pull; a store write already started still lands), `age()` and `version()`. Every failed pull
reaches `onError` with a `code`: `FETCH_FAILED`, `HTTP_STATUS`, `SIGNATURE`,
`CLAIMS`, `STALE_VERSION`, `RULES_REFUSED`, `STORE`, `EXPIRED` or `TOO_LARGE`.
A failed pull keeps the last good rules serving; `EXPIRED` (past `exp +
maxStaleMs`) and a restored copy the live keys refuse withdraw them. The token must be signed with RS256, PS256, ES256 or EdDSA and carry
`ver`, `iat`, `exp` and `rules`; its rules pass the restricted profile. A Redis
store is your own `PolicyStore` over your client. More in the
[remote policy guide](./docs/guide/remote-policy.md).

### Guards over a remote policy

`policyGuard` (REST) and `applyGraphqlPolicy` (GraphQL) take the source where
they took raw rules. Each request is decided against `policy.current()`, so a
new `ver` applies without a restart. While the source holds none (before the
first pull, after a withdrawal, beyond `maxStaleMs`) the guards **fail closed**:
REST answers 503 and GraphQL returns an error with `extensions.code`
`SERVICE_UNAVAILABLE` and `extensions.http.status` 503. Each withdrawal is logged
once. A refused subscription stream stays open and only its events are refused.
One operation may see two policy versions across its fields while a new `ver`
swaps in. An object that looks like a source (has `current` or `subscribe`) but
was not built with `policySource()` throws at wrap time instead of being read
as rules. Nothing is ever allowed for lack of a policy.

```ts
import { remotePolicy } from '@softistx/security/policy/remote';
import { policyGuard } from '@softistx/security/integrations/hono';

const policy = remotePolicy({
  url: 'https://policy.example.com/tenants/acme/rules',
  audience: 'billing-api',
  typ: 'rules+jwt',
  issuer: 'https://policy.example.com',
});

app.use('/api/*', bearerAuth(), policyGuard(policy)); // 503 until a policy is held
```

```ts
import type { PolicyClaims } from '@softistx/security/policy';
import { applyGraphqlPolicy } from '@softistx/security/policy/graphql';

// Every field is wrapped (and every subscription's `subscribe`), because the
// rules can change; an unnamed field costs a lookup, no promise.
const schema = applyGraphqlPolicy(rawSchema, policy, {
  getClaims: (context) => (context as { claims: PolicyClaims }).claims,
});
```

Introspection (`__schema`, `__type`) stays open even while the source holds
none: it describes the schema, not data. Source mode replaces every field's
`resolve`, so a server with an execution-level `fieldResolver` (or
`subscribeFieldResolver`) must pass the same one in the options.

Under `unmatched: deny` the uncovered root fields are denied. The `strict`
non-null check cannot run at wrap time in this mode, since the rules are not
known yet. Raw rules behave exactly as before.

## GraphQL wrapper (`@softistx/security/policy/graphql`)

Not re-exported from `@softistx/security/policy` — importing it pulls in `graphql`
and `@graphql-tools/utils`.

```ts
import { loadRawRulesFromEnv } from '@softistx/security/policy';
import { applyGraphqlPolicy } from '@softistx/security/policy/graphql';

const rawRules = await loadRawRulesFromEnv({ envVar: 'RULES_FILE', fallbackPath: 'rules.yaml' });

const schema = applyGraphqlPolicy(rawSchema, rawRules, {
	getClaims: (context) => (context as { claims: PolicyClaims }).claims,
	logger: console, // optional; the default logs nothing
});
```

Accepts a raw document only (never a pre-compiled `CompiledPolicy`) — it
validates and compiles internally, once, at wrap time, not per request.

Options (`ApplyGraphqlPolicyOptions`, which extends `GuardOptions`):

| Option | Meaning |
| --- | --- |
| `getClaims(context)` | required (`GuardOptions`): the caller's claims from the resolver context |
| `logger` | (`GuardOptions`) a `PolicyLogger` (`{ info, warn, error }`, e.g. `console`) for a policy outage and a skipped `strict`; default a no-op that logs nothing |
| `permissions(context)` | (`GuardOptions`) the subject and relation backend for `keto` / `relations` rules, e.g. `oryRelations()` |
| `strict` | default `true`: throw `NonNullRuleFieldError` for a rule-covered non-null field |
| `fieldResolver` | the fallback for a guarded field with no `resolve`; default `defaultFieldResolver` |
| `subscribeFieldResolver` | the same for `subscribe`; default `defaultFieldResolver`. Pass the one your server's execution uses |

For every `typeName.fieldName` covered by a rule, the resolver is replaced with
a wrapper that runs the same authorities + expression check as
`evaluateGraphql`, delegating to the original (or `defaultFieldResolver`) on
ALLOW, and throwing a `GraphQLError` (`extensions.code: 'FORBIDDEN'`) on DENY.
Its `message` is the i18n key (`errors.forbidden`, `errors.unauthenticated`,
the rule's `message`) and its `extensions` hold only `code` (plus
`http.status` 503 for an outage): the rule's reason never reaches the client.
It goes to `logger.error` and stays on the error as `debugMessage`, beside the
`status`, `messageKey` and `errorCode` a Hono `PolicyRefusal` carries, and the
same brand, so an error mask that recognises the brand can translate
`messageKey` and show `debugMessage` in development only.
Fields with no rule entry are left untouched, except the root fields of
`Query`, `Mutation` and `Subscription` under `global.unmatched: deny`, which
are refused. A subscription field is checked twice: its `subscribe` function is
wrapped as well as `resolve`, so a denied subscription is refused before its
async iterator is created and nothing is subscribed to. The original schema is never
mutated; `mapSchema` returns a new one. That works for Yoga, Apollo, Mercurius,
or a hand-rolled `makeExecutableSchema` — no GraphQL server library is a
dependency of this package.

GraphQL expressions see `claims`, `args`, `source` (the parent value) and
`info` (`GraphQLResolveInfo`).

**Non-null fields.** A resolver error on `String!` / `ID!` propagates to the
nearest nullable ancestor and can wipe unrelated siblings. `applyGraphqlPolicy`
defaults to `strict: true`: it throws `NonNullRuleFieldError` at wrap time for
any rule-covered field whose type is non-null. Mark the field nullable, or pass
`strict: false` to acknowledge the cascade. With a `PolicySource`, `strict` is
skipped (the rules can change after wrap time) and a warning is logged if you
pass `strict: true`.

**Since 3.0.0 it honours every decision.** It used to branch on `DENY` alone,
so a field under a rule the REST guard answers 401 for let an anonymous caller
straight to its resolver. It now throws `UNAUTHENTICATED` for a caller the
floor turned away, and carries a Keto rung's `NOT_FOUND` / `FORBIDDEN` code and
i18n key onto the `GraphQLError`.

## Coverage (`@softistx/security/policy/coverage`)

Which operations do the rules name, and which rules name nothing? No
Bun-only imports (checked by `subpath.spec.ts`), so it runs in a browser or an
edge runtime (a rules editor, a CI check).

```ts
import { coverage, graphqlOperations } from '@softistx/security/policy/coverage';
import { parseRules } from '@softistx/security/policy';

const policy = parseRules(rawRules);
const report = coverage(policy, [
	...graphqlOperations(schema), // a GraphQLSchema or SDL text: ['Query.me', …]
	'GET /api/things/{id}', // METHOD path; {id} and :id read alike
]);
// { covered: [...], public: [...], uncovered: [...], stale: [...] }
expect(report.uncovered).toEqual([]);
expect(report.stale).toEqual([]);
```

| Name | Signature |
| --- | --- |
| `graphqlOperations` | `(schema: GraphQLSchema \| string) => string[]` — the `Type.field` root fields of `Query`, `Mutation`, `Subscription` |
| `coverage` | `(policy: CompiledPolicy, operations: readonly string[], options?: CoverageCheckOptions) => CoverageReport` |
| `CoverageCheckOptions` | `{ placeholder?: string }` — substituted for every `{param}` and `:param` of a REST operation before its path is matched; default `__id__`. Keep it a value no literal segment could be, or a rule on `/users/me` would cover `/users/{id}` |
| `CoverageReport` | `{ covered, public, uncovered, stale: string[] }` |

An operation is covered when a rule names it, public when the rule is
`public: true`, uncovered when no rule does. `stale` lists rules that match no
operation: `METHOD pattern` (basePath included) on REST, `Type.field` on
GraphQL. Each transport is judged only when the list holds an operation of it:
a GraphQL-only list leaves REST rules unjudged, and the reverse. REST
operations are matched by the compiled matchers the guard uses, HEAD included
(a HEAD operation with only a HEAD rule is uncovered under `unmatched: deny`,
as the guard refuses it); a rule on a non-root GraphQL type (`User.email`) is not judged.
Uncovered is about the file, not the guard: under `unmatched: deny` an
uncovered operation is refused, otherwise it is open. `coverage` throws on an
operation that is neither `METHOD /path` nor `Type.field`. For a route table,
`unnamedOperations` (above) also skips middleware mounts; see
[Coverage guide](./docs/guide/coverage.md).

## Trusted gateway (`@softistx/security/gateway`)

Which gateway may name the caller in data the client could otherwise write —
the `X-User-*` headers a REST auth middleware reads, the `extensions` a
GraphQL one reads. Give both middlewares the same `trustedGateway`, so one
secret means the same thing to a REST and a GraphQL service.

```ts
import { gatewaySecret } from '@softistx/security/gateway';

const trustedGateway = gatewaySecret({ secret: process.env.GATEWAY_SECRET! });
await trustedGateway(request.headers); // true only with the secret in x-gateway-secret
```

- The header is `x-gateway-secret` unless you name another with `header`,
  and it is compared in constant time.
- A secret shorter than 16 characters is a `TypeError` when `gatewaySecret`
  is built — an unset variable stops the server instead of trusting an empty
  header.
- A `GatewayTrust` is any `(headers) => boolean | Promise<boolean>`, for a
  proof other than a shared secret.
- `GATEWAY_SECRET_HEADER` is the default header's name, for the gateway's
  side of the wiring.
- `requireGatewayTrust(options, { caller, reads, alternative, call? })` (the
  second argument is a `GatewayTrustSite`) is the `TypeError` a middleware
  throws when it was given no `trustedGateway`; `assertGatewaySecret(secret,
  caller)` is the 16-character check, for a helper that *sends* the secret.

It imports nothing, so a service that uses only this pays for nothing else.

## Integrations

### `claimsFromOryPrincipal` (`@softistx/security/integrations/ory`)

The one mapper from a resolved Ory caller to the `PolicyClaims` a rule sees.

There were two, and they had drifted. The REST auth middleware wrote `exp` as
an **ISO string** into a field declared `number`; the GraphQL one wrote it as
seconds but dropped `email_verified`, `aal` and `aud`. The same caller reached the same rule as two different objects
depending on the transport, so `expression: "claims.aal === 'aal2'"` guarded a
REST route and silently guarded nothing on a GraphQL field. Both middlewares
call this now.

`PolicyClaims` is **Kratos/OIDC-shaped**: `sub`, `kind`, `email`,
`email_verified`, `aal`, `aud`, `clientId`, `scope`, `iss`, `exp` (NumericDate
— seconds, RFC 7519 §2). The legacy OAuth vocabulary (`username`, `authorities`,
`roles`, `uid`, `user`) is still there and still checked by
`checkAuthorities`, but it is marked `@deprecated`. The `permissions` claim is
not deprecated: the rule-level `permissions` term reads it (see
`checkPermissions`).

An Ory caller has **no** `authorities` and **no** `roles` — deliberately. Keto
answers per object; the only way an `authorities:` group is satisfied is
through the space-split `scope`.

This module imports `@nxgt/ory-sdk` and is its own entrypoint: a service that
resolves callers some other way never loads it and never installs the optional
peer.

### `policyGuard` (`@softistx/security/integrations/hono`)

```ts
import { loadRawRulesFromEnv } from '@softistx/security/policy';
import {
  POLICY_CLAIMS_KEY,
  PolicyRefusal,
  policyGuard,
} from '@softistx/security/integrations/hono';

const rawRules = await loadRawRulesFromEnv({ envVar: 'RULES_FILE', fallbackPath: 'rules.yaml' });

// Your auth middleware puts the verified caller's claims on the context.
app.use('/api/*', async (c, next) => {
  c.set(POLICY_CLAIMS_KEY, await verify(c.req.header('authorization')));
  await next();
});
app.use('/api/*', policyGuard(rawRules));

// A refusal answers its own status; this handler only shapes the body.
app.onError((err, c) =>
  PolicyRefusal.is(err)
    ? c.json({ message: err.messageKey, code: err.errorCode }, err.status)
    : c.json({ message: 'errors.internal' }, 500),
);
```

`verify` stands for your token check.

Accepts a raw document, compiled internally once when `policyGuard(...)` is
called, or a `PolicySource` such as `remotePolicy()` (503 while it holds
none; see [Remote rules](#remote-rules-softistxsecuritypolicyremote)). If a service also needs a `CompiledPolicy` for direct
`evaluateRest` calls, load the raw document once and derive both:
`const rawRules = await loadRawRulesFromEnv(...); const policy = compilePolicy(rawRules);`.

Must run after the token-resolution middleware that puts the caller's claims
on the **context** — `ctx.set(POLICY_CLAIMS_KEY, claims)` (`'X-Claims'`), or
wherever the `getClaims(ctx)` option reads them — not on request headers, so
nothing a client sends can reach the decision directly.

```ts
app.use('/api/*', policyGuard(rawRules, {
  getClaims: (c) => c.get('user')?.claims, // default: c.get(POLICY_CLAIMS_KEY)
  logger: console,                          // default: logs nothing
}));
```

A rule's `req` is read the way the handler reads the request: `req.query` is
`c.req.query()` and `req.cookies` is `getCookie(c)` — the first value of a
repeated name, decoded once, quotes stripped. So the value a rule checks is
the value the handler acts on. `req.body` is the parsed JSON body when the
content type is JSON as Hono's validator detects it (`application/json` or
`application/<x>+json`, any case), and `undefined` otherwise or when it does
not parse. A handler that calls `c.req.json()` without checking the content
type parses what the guard did not, so write a body expression to fail on
`undefined` (`req.body?.ownerId === claims.sub`, never a negation). The
handler still reads the exact bytes sent, through `c.req.text()` or
`c.req.raw`, which a signature check needs.

It refuses by throwing a `PolicyRefusal`, an `HTTPException` carrying
`errorCode`, `messageKey` (also its `message`) and `debugMessage` (the rule's
reason, for logs only): 401 `UNAUTHENTICATED`, 403 `FORBIDDEN` on DENY — or 404
`NOT_FOUND` when the refusal came from a `keto` rung declaring
`onDeny: NOT_FOUND` — and 503 `SERVICE_UNAVAILABLE` while a `PolicySource`
holds no policy. On ALLOW / NOT_APPLICABLE it calls `next()`. Recognise it with
`PolicyRefusal.is(err)`, which reads a registered brand, so it holds across two
installed copies, so an error handler that recognises `PolicyRefusal` can
translate `messageKey`. Without any error handler, Hono's default still
answers the refusal's own status, with `messageKey` as a plain-text body.

Keep `debugMessage` out of production responses: log it instead.

`PolicyRefusalCode` (`'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND' |
'SERVICE_UNAVAILABLE'`) and `PolicyRefusalStatus` (`401 | 403 | 404 | 503`)
type the two fields, for a body of your own:

```ts
import type {
  PolicyRefusalCode,
  PolicyRefusalStatus,
} from '@softistx/security/integrations/hono';

const titles: Record<PolicyRefusalCode, string> = {
  UNAUTHENTICATED: 'Sign in',
  FORBIDDEN: 'Not allowed',
  NOT_FOUND: 'Not found',
  SERVICE_UNAVAILABLE: 'Try again later',
};
const retryable = (status: PolicyRefusalStatus) => status === 503;
```

The decision logs go to the `logger` option (`PolicyLogger`: `info`, `warn`,
`error`); there are none by default:

```ts
import type { PolicyLogger } from '@softistx/security/policy';

const logger: PolicyLogger = console; // or your app's logger
app.use('/api/*', policyGuard(rawRules, { logger }));
```

This subpath needs `hono`, an optional peer: install it when you import
`…/integrations/hono`.

### `oryRelations` for REST (`@softistx/security/integrations/hono/ory`)

What a rules file's `relations` (and `keto`) terms need in order to be
answerable. It returns the subject and a `checkRelations` bound to the
per-request `ketoChecks` loader, so one rung is one batched round trip. Mount
it exactly as `ketoPermissions()` below, which is this function under its old
name (`ketoPermissions === oryRelations`):

```ts
import { oryRelations } from '@softistx/security/integrations/hono/ory';

app.use('/api/*', policyGuard(rawRules, { permissions: oryRelations() }));
```

A `keto` rung still walks the sequential, short-circuiting
`evaluateRequirement` of `@nxgt/ory-sdk`, so a `keto` rule asks exactly what it
always asked; a `relations` rung batches its queries into one checker call. The
decisions are the same, including where an id cannot be read: a term throws
only when a sequential walk would have reached it.

### `ketoPermissions` for REST (`@softistx/security/integrations/hono/keto`)

What a rules file's `keto` terms need in order to be answerable. Own
entrypoint, only REST module in this package that imports `@nxgt/ory-sdk`:

```ts
import { policyGuard } from '@softistx/security/integrations/hono';
import { ketoPermissions } from '@softistx/security/integrations/hono/keto';

app.use('*', oryAuth(ory), oryChecks(ory));
app.use('/api/*', requireAuthenticated(), policyGuard(rawRules, { permissions: ketoPermissions() }));
```

It reads `ory.subject` from `oryAuth()` and the per-request `ketoChecks`
DataLoader from `oryChecks(ory)`, which must therefore be mounted **before**
the guard. That loader memoises by Keto's own `Bookmark:b1#view@idn-7`
notation, so the same question asked by the rules file and again by a
`ketoCheck()` on the route costs one round trip.

The DNF walk itself is `evaluateRequirement` from `@nxgt/ory-sdk`, not a copy —
so the rules file and `ketoCheck()` cannot disagree about
`[[A, B], [C]]`.

`@nxgt/ory-sdk` is an **optional** peer: a service whose rules file has no `keto`
term never imports this subpath. A rule that carries a `keto` term with no
evaluator supplied **throws**; it is never an allow.

The guard calls `permissions` only when the rule it matched reaches a `keto`
rung, once per request. A route with no `keto` term, and a path no rule
names, never call it, so they keep working on an app where `oryChecks(ory)`
is mounted on a narrower prefix than the guard, or not at all. A `keto` rule
on such an app fails with
`` policyGuard: a rule carries a `keto` check, but oryChecks(ory) is not mounted on this app — mount it before the guard. ``

### `oryRelations` for GraphQL (`@softistx/security/integrations/graphql/ory`)

The twin of the REST adapter: `permissions: oryRelations()` in
`applyGraphqlPolicy`, reading `ory.subject` and `ketoChecks` off the context.
`ketoPermissions()` below is the same function
(`ketoPermissions === oryRelations` for GraphQL too).

### `ketoPermissions` for GraphQL (`@softistx/security/integrations/graphql/keto`)

```ts
import { applyGraphqlPolicy } from '@softistx/security/policy/graphql';
import { ketoPermissions } from '@softistx/security/integrations/graphql/keto';

const policed = applyGraphqlPolicy(schema, rawRules, {
	getClaims: (ctx) => (ctx as IContext).claims,
	permissions: ketoPermissions(),
});
```

Reads `ory.subject` and the `ketoChecks` DataLoader off the GraphQL context,
which your auth plugin must put there before the policed schema is served. Same consequence as REST: a `@permission` on the field and a `keto` rung
asking the same question cost one round trip.

As on REST, `permissions` is called only for a field whose rule reaches a
`keto` rung. Other policed fields resolve without `useKetoChecks`; a `keto`
field without it fails with
`` applyGraphqlPolicy: a rule carries a `keto` check, but useKetoChecks(ory) is not registered on this server ``.

## Things that bite

- **`authorities` AND/OR vs `keto` / `permissions` / `relations` OR/AND.** Do
  not "make them consistent".
- **`keto[].permissions: []` admits nobody; `keto[].permissions: [[]]` admits
  everyone.** The rule-level `permissions` term and `relations[].require` are
  stricter: both forms are refused at parse time.
- **`permissions` needs the scope.** A permission only in `claims.permissions`
  never holds; the claim can narrow a grant, not add one. `authorities` and
  `roles` are not consulted.
- **`permissions` takes literal names.** `$domain` is substituted in
  `authorities` only.
- **A rule-level `permissions` is not `keto[].permissions`.** Names and
  nesting look alike; one lists strings on the rule, the other lists objects
  inside a `keto` entry.
- **A `relations` term without a checker throws**, never allows, like `keto`.
- **`public` cannot be combined with `relations`**, as with `keto`.
- **`param.` is the rules-file pattern, not the Hono route.**
- **`global.unmatched: deny` now covers GraphQL root fields** (4.6.0). It
  used to throw at compile beside a `graphql:` block; it now denies every
  `Query`, `Mutation` and `Subscription` field no rule names, with or without
  a `graphql:` block: a REST-only document passed to `applyGraphqlPolicy`
  denies every root field. Name them all before you turn it on.
- **Introspection stays open under `deny`, on purpose.** `__schema`, `__type`
  and `__typename` are not fields of the root types, so they are never
  wrapped. Turn introspection off in the server if it must not be public.
- **A denied non-null root field nulls `data`.** The unmatched-deny wrapper is
  not subject to `strict`, which only guards fields a rule names; an uncovered
  `ping: String!` that is refused takes its siblings down with it.
- **A subscription rule runs at two points.** At `subscribe` time `source` is
  the root value; at `resolve` time, per event, it is the event payload. A rule
  that reads `source` sees a different value at each, and since 4.6.0 it is
  also evaluated at `subscribe`, where earlier versions never ran it.
- **Pass your execution-level resolvers.** A server that runs graphql-js with
  its own `fieldResolver` or `subscribeFieldResolver` must give the same
  functions to `applyGraphqlPolicy`: a guarded field with no resolver of its
  own falls back to them, and to `defaultFieldResolver` otherwise.
- **Root types are found by role.** A `schema { query: Root }` rename is
  honoured by `applyGraphqlPolicy` and `graphqlOperations`, and the rules key is
  then `Root`, not `Query`.
- **A `keto` term without an evaluator throws**, never allows. Only a rule
  that carries one needs the evaluator: the provider is called lazily.
- **HEAD faces what a GET would**, `unmatched` included; a `HEAD` entry can
  only restrict it.
- **No any-method entry.** Close `app.all` routes and methods the schema
  cannot name with `global.unmatched: deny`.
- **`rateLimit` / `cors` / `providers` validate and go nowhere.**
- **A rule reading `req.headers` reads what the client wrote.** An
  `expression` on a header is no proof of who sent it; identity comes from
  `claims`, which the authentication middleware sets.

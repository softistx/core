# Migrating from 4.x to 5.0

5.0 makes `@softistx/security` stand alone: it installs from the public npm
registry with no token, depends on no other `@softistx/*` package, and its
refusals carry their own error class. Each section below is one breaking
change, with the 4.x code and the 5.0 code side by side.

Upgrade checklist:

1. [Install from npm or keep GitHub Packages](#install-from-npm-or-from-github-packages).
2. [Fix unknown top-level keys in your rules files](#unknown-top-level-keys-throw).
3. [Recognise `PolicyRefusal` in your error handler](#policyrefusal-replaces-the-shared-exception).
4. [Expect the refusal's own status without an error handler](#a-refusal-answers-its-status-without-an-error-handler).
5. [Match GraphQL refusals by `extensions.code`](#a-graphql-refusals-message-is-its-key).
6. [Pass a `logger` to keep the logs](#nothing-is-logged-by-default).
7. [Add `hono` to a service that uses the Hono guard](#hono-is-an-optional-peer).
8. [Put the claims where the guard reads them](#no-other-softistx-package-is-installed).

## Install from npm or from GitHub Packages

4.x was published to GitHub Packages only, so every install needed a token
and a scope entry. 5.0 is on the public npm registry too.

Before (4.x):

```toml
# bunfig.toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```

```bash
GITHUB_TOKEN=... bun add @softistx/security@^4
```

After (5.0), from npm, with no scope entry and no token:

```bash
npm i @softistx/security
# or
bun add @softistx/security
```

Every 5.x version is still published to GitHub Packages too. A project that
maps the `@softistx` scope there for other `@softistx/*` packages keeps its
`bunfig.toml` (or `.npmrc`) unchanged and installs 5.0 from there:

```bash
GITHUB_TOKEN=... bun add @softistx/security@^5
```

## Unknown top-level keys throw

A rules document's top level holds `global`, `rest` and `graphql`. 4.x
dropped any other key silently, so a typo such as `rset:` left an empty
policy. 5.0 throws a `ZodError` from `parseRules`, `loadRulesFromFile`,
`policyGuard` and `applyGraphqlPolicy`; its message lists the issues as JSON,
including `"message": "Unrecognized key: \"rset\""` (see
[Troubleshooting](../troubleshooting.md#unrecognized-key-rule-a-rules-document-that-no-longer-loads)). Keys starting with
`x-` are accepted, for YAML anchors, and dropped from the parsed result,
except in the restricted profile (`remotePolicy`,
`parseRules(raw, { profile: 'restricted' })`), which still refuses them: a
signed document is JSON and has no anchors.

Before (4.x, loaded, and the anchors block was ignored):

```yaml
rungs:
  admin: &admin
    authorities: [[ADMIN]]
rest:
  /users:
    GET: *admin
```

After (5.0):

```yaml
x-rungs:
  admin: &admin
    authorities: [[ADMIN]]
rest:
  /users:
    GET: *admin
```

See [`Unrecognized key: "rule"`](../troubleshooting.md#unrecognized-key-rule-a-rules-document-that-no-longer-loads).

## `PolicyRefusal` replaces the shared exception

4.x `policyGuard` refused by throwing the `CustomException` class of an
internal shared package. 5.0 throws a `PolicyRefusal`, exported from
`@softistx/security/integrations/hono`: a Hono `HTTPException` carrying
`errorCode`, `messageKey` (also its `message`) and `debugMessage` (the rule's
reason, for logs only).

| Refusal | `status` | `errorCode` |
| --- | --- | --- |
| no claims | 401 | `UNAUTHENTICATED` |
| DENY | 403 | `FORBIDDEN` |
| a `keto` / `relations` rung with `onDeny: NOT_FOUND` | 404 | `NOT_FOUND` |
| a `PolicySource` holding no policy | 503 | `SERVICE_UNAVAILABLE` |

Before (4.x):

```ts
app.onError((err, c) =>
  err instanceof CustomException
    ? c.json({ message: translate(err.messageKey) }, err.status)
    : c.json({ message: 'errors.internal' }, 500),
);
```

After (5.0):

```ts
import type { PolicyLogger } from '@softistx/security/policy';
import { PolicyRefusal } from '@softistx/security/integrations/hono';

const logger: PolicyLogger = console; // or your app's logger

app.onError((err, c) => {
  if (PolicyRefusal.is(err)) {
    logger.warn(err.debugMessage ?? ''); // the rule's reason: logs only
    return c.json({ message: translate(err.messageKey), code: err.errorCode }, err.status);
  }
  return c.json({ message: 'errors.internal' }, 500);
});
```

Use `PolicyRefusal.is(err)`, not `instanceof`: it reads a registered brand, so
it holds when two copies of the package are installed.

## A refusal answers its status without an error handler

The 4.x exception extended `Error`, so an app with no `app.onError` answered
every refusal 500. A `PolicyRefusal` is an `HTTPException`, so Hono's default
handler answers its own status, with `messageKey` as a plain-text body.

Before (4.x), no error handler:

```text
GET /api/users  (anonymous)
→ 500 Internal Server Error
```

After (5.0), same app:

```text
GET /api/users  (anonymous)
→ 401  errors.unauthenticated
```

Add the `onError` above when you want a JSON body. A test that expected 500
for a refused request now gets 401, 403, 404 or 503.

## A GraphQL refusal's message is its key

4.x `applyGraphqlPolicy` sent the rule's reason to the client: as the
`message` of a plain DENY and in `extensions.reason`. 5.0 sends the i18n key as
the `message` (`errors.forbidden`, `errors.unauthenticated`,
`errors.not-found` for a `keto` / `relations` rung with `onDeny: NOT_FOUND`, or
the rule's `message`) and only `code` in `extensions` (plus `http.status` 503 for an
outage). The reason goes to `logger.error` and stays on the error as
`debugMessage`.

Before (4.x response):

```json
{
  "errors": [{
    "message": "Insufficient authorities for Query.users",
    "extensions": { "code": "FORBIDDEN", "reason": "Insufficient authorities for Query.users" }
  }]
}
```

After (5.0 response):

```json
{
  "errors": [{
    "message": "errors.forbidden",
    "extensions": { "code": "FORBIDDEN" }
  }]
}
```

A client that matched the message text or read `extensions.reason` matches
`extensions.code` instead:

```ts
// Before
if (error.message.startsWith('Insufficient authorities')) showForbidden();
// After
if (error.extensions?.code === 'FORBIDDEN') showForbidden();
```

The error also carries the `PolicyRefusal` brand, `status`, `messageKey` and
`errorCode`, so an error mask that recognises the brand can translate
`messageKey` and show `debugMessage` in development only.

## Nothing is logged by default

4.x wrote the guard's decisions and outages to a shared logger of its own.
5.0 `policyGuard` and `applyGraphqlPolicy` log nothing unless you pass a
`logger`: any object with `info`, `warn` and `error` (`PolicyLogger`), such as
`console` or your app's logger.

Before (4.x, logged without asking):

```ts
app.use('/api/*', policyGuard(rawRules));
const schema = applyGraphqlPolicy(rawSchema, rawRules, { getClaims });
```

After (5.0):

```ts
import type { PolicyLogger } from '@softistx/security/policy';

const logger: PolicyLogger = console;
app.use('/api/*', policyGuard(rawRules, { logger }));
const schema = applyGraphqlPolicy(rawSchema, rawRules, { getClaims, logger });
```

`remotePolicy()` already logged nothing by default; `RemotePolicyLogger` is
now an alias of `PolicyLogger`.

## `hono` is an optional peer

4.x listed `hono` in its own dependencies, so every install pulled it. 5.0
lists it as an optional peer, needed only by the `…/integrations/hono` subpaths. A
GraphQL-only or engine-only service no longer installs it.

`graphql` moved the same way: it is an optional peer (`^16.9.0 || ^17.0.0`),
so a GraphQL app installs `graphql` itself (16.9+ or 17), and the package uses
that copy instead of bringing its own.

Before (4.x `package.json`):

```json
{
  "dependencies": {
    "@softistx/security": "^4.7.0"
  }
}
```

After (5.0), a service that imports `@softistx/security/integrations/hono`:

```json
{
  "dependencies": {
    "@softistx/security": "^5.0.0",
    "hono": "^4.13.4"
  }
}
```

## No other `@softistx` package is installed

5.0 depends on no other `@softistx/*` package. Code that imported a shared
helper only because the guard needed it can drop that import, and the claims
key now comes from this package.

Before (4.x), the auth middleware set the claims under a key imported from a
shared package:

```ts
app.use('/api/*', async (c, next) => {
  c.set(USER_HEADERS.CLAIMS, await verify(c.req.header('authorization')));
  await next();
});
app.use('/api/*', policyGuard(rawRules));
```

After (5.0):

```ts
import { Hono } from 'hono';
import type { PolicyClaims } from '@softistx/security/policy';
import { POLICY_CLAIMS_KEY, policyGuard } from '@softistx/security/integrations/hono';

const app = new Hono<{ Variables: { [POLICY_CLAIMS_KEY]: PolicyClaims } }>();

app.use('/api/*', async (c, next) => {
  c.set(POLICY_CLAIMS_KEY, await verify(c.req.header('authorization'))); // 'X-Claims'
  await next();
});
app.use('/api/*', policyGuard(rawRules));
```

Or tell the guard where your middleware already puts them:

```ts
app.use('/api/*', policyGuard(rawRules, {
  getClaims: (c) => c.get('user')?.claims,
}));
```

`POLICY_CLAIMS_KEY` is `'X-Claims'`, the key the 4.x guard read, so a
middleware that set that literal string keeps working.

# Troubleshooting

One entry per error, headed by the message as the code throws it.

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

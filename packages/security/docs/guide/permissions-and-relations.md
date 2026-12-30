# Permissions and relations

> 5.x takes security fixes only; the policy engine continues in `@softistx/limix` ([migration guide](https://github.com/softistx/limix/blob/develop/packages/limix/docs/migrating-from-security.md)).

Two rule terms ask for more than `authorities` does:

- `permissions`: named permissions as alternatives, answered from the token.
- `relations`: per-object relation checks, answered by a backend through a
  `RelationChecker`.

Both exist on REST and GraphQL rules and are evaluated in this order, after
the authentication floor: `authorities`, `permissions`, `expression`, `keto`,
`relations`. The local checks run first so that no network call is spent on a
question already answerable.

## `permissions`: alternatives of permissions

The check is `checkPermissions(rule, claims)`, exported from `@softistx/security/policy`; it takes literal names (no `$domain` substitution).

```yaml
rest:
  /documents/:id:
    GET:
      permissions: [[documents:read]]
    PUT:
      permissions: [[documents:write], [documents:admin, audit:read]]
graphql:
  Mutation:
    publishDocument:
      permissions: [[documents:publish]]
```

The outer list is OR, each inner list is AND: `PUT` above passes for a caller
holding `documents:write`, or `documents:admin` and `audit:read` together.

A permission **holds** when:

1. it is one of the space-separated tokens of `claims.scope`, and
2. if the caller has a `claims.permissions` array, it is in that array too.

| scope | `permissions` claim | rule `[[a]]` |
| --- | --- | --- |
| `a` | absent | pass |
| `a` | `[a]` | pass |
| `a` | `[b]` or `[]` | refused |
| `b` | `[a]` | refused |
| absent | `[a]` | refused |

`authorities` and `roles` are never read by this term. `permissions: []` and
`permissions: [[]]` are refused when the document is parsed. A refusal is a
403 (`DENY` without a `denial`), like an `authorities` refusal.

Note the nesting is the opposite of `authorities` (outer AND, inner OR) and the
same as `relations`.

## `relations`: per-object checks

```yaml
rest:
  /bookmarks/:id:
    PATCH:
      relations:
        - require: [[{ namespace: Bookmark, relation: view, id: param.id }]]
          message: bookmarks.errors.not-found
        - require: [[{ namespace: Bookmark, relation: edit, id: param.id }]]
          onDeny: FORBIDDEN
graphql:
  Mutation:
    updateNote:
      relations:
        - require: [[{ namespace: Note, relation: edit, id: args.id }]]
          onDeny: FORBIDDEN
```

Each entry of the list is a **rung**: a requirement in DNF (outer OR, inner
AND), a denial (`NOT_FOUND` by default, or `FORBIDDEN`) and an optional i18n
`message`. Rungs run in order and stop at the first that fails, which is how
the 404-then-403 ladder is written: a stranger is told the object is not there,
a viewer who tries to write is told they may not.

`id` is read from the request: `param.<name>`, `query.<name>` or `json.<path>`
on REST, `args.<path>` or `source.<path>` on GraphQL. A list requires the
relation on every element; a path that resolves nothing throws, since it is a
wiring mistake and not a policy decision.

### The `RelationChecker` port

```ts
import type { RelationChecker } from '@softistx/security/policy';

const checkRelations: RelationChecker = async (queries) =>
	queries.map((q) => myGraph.has(q.namespace, q.object, q.relation, q.subject));
```

The evaluator calls it **once per rung**, with every query of every alternative
of that rung, and expects one boolean per query in the same order. Hand it to
the guard through the `permissions` option; the provider returns
`{ subject, checkRelations }` per request:

```ts
app.use('/api/*', policyGuard(rawRules, {
	permissions: (ctx) => ({ subject: ctx.get('userId'), checkRelations }),
}));
```

### Ory: `oryRelations()`

```ts
import { oryRelations } from '@softistx/security/integrations/hono/ory';
import { oryRelations as oryGraphqlRelations } from '@softistx/security/integrations/graphql/ory';

app.use('/api/*', policyGuard(rawRules, { permissions: oryRelations() }));
applyGraphqlPolicy(schema, rawRules, { getClaims, permissions: oryGraphqlRelations() });
```

It needs the optional `@nxgt/ory-sdk` peer and the per-request `ketoChecks`
loader (`oryChecks(ory)` on REST, `useKetoChecks(ory)` on GraphQL), registered
before the guard. The loader memoises by tuple, so a rung is one batched round
trip, and the same question asked again by another rail is free.

## `keto` is an alias

`keto: [{ permissions: [[{ namespace, permit, id }]] }]` is the same rung as
`relations: [{ require: [[{ namespace, relation: <permit>, id }]] }]` and
produces the same decisions, denials and messages. Existing rules files keep
working unchanged, as do the `ketoPermissions()` imports from
`.../hono/keto` and `.../graphql/keto`, which are `oryRelations()` under its old
name.

A `relations` rung batches its queries into one checker call but decides as
the sequential walk does: a term whose id cannot be read throws only when the
walk would have reached it. Prefer `relations` for new rules.

Troubleshooting lives in [troubleshooting.md](../troubleshooting.md).

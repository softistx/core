# Coverage: which operations do the rules name?

> 5.x takes security fixes only; the policy engine continues in `@softistx/limix` ([migration guide](https://github.com/softistx/limix/blob/develop/packages/limix/docs/migrating-from-security.md)).

A rules file protects what it names. Whether it names everything is a question
for a test, not for a review. `coverage()` answers it for REST and GraphQL with
one report, from the subpath `@softistx/security/policy/coverage`, which imports
nothing Bun-only and so also runs in a browser or an edge runtime.

## The report

```ts
import { parseRules } from '@softistx/security/policy';
import { coverage, graphqlOperations } from '@softistx/security/policy/coverage';

const policy = parseRules(rawRules);
const report = coverage(policy, [
	...graphqlOperations(sdlOrSchema),
	'GET /api/things',
	'GET /api/things/{id}',
]);
```

| List | Meaning |
| --- | --- |
| `covered` | a rule names the operation and asks something of the caller |
| `public` | a rule names it and says `public: true` |
| `uncovered` | no rule names it |
| `stale` | a rule that matches no operation you gave (`METHOD pattern` or `Type.field`) |

An operation is `METHOD /path` (`{id}` and `:id` read alike; the path includes
`global.basePath`) or `Type.field`. Anything else throws
`coverage: operation "…" is neither "METHOD /path" nor "Type.field"`.

| API | Signature |
| --- | --- |
| `coverage` | `(policy: CompiledPolicy, operations: readonly string[], options?: CoverageCheckOptions) => CoverageReport` |
| `graphqlOperations` | `(schema: GraphQLSchema \| string) => string[]` |
| `CoverageCheckOptions.placeholder` | substituted for every `{param}` and `:param` of a REST operation before matching; default `__id__`. It must be a value no literal segment could be, or a rule on `/users/me` would cover `/users/{id}` |

Stale rules are judged per transport, and only when the list holds at least
one operation of it: a GraphQL-only list does not make every REST rule stale,
nor the reverse.

REST operations go through the same compiled matchers and the same HEAD-faces-GET
rule as `evaluateRest`, so the report and the guard cannot disagree. A HEAD
operation is `public` only when every rule it faces is, and under
`unmatched: deny` it is uncovered unless a GET rule names it too (a HEAD-only
rule is refused, as the guard refuses it).

A rule on a type that is not `Query`, `Mutation` or `Subscription` (`User.email`)
is not judged: the operations are root fields, so such a rule could only ever
look stale.

## Listing GraphQL operations

`graphqlOperations(schema | sdl)` returns the `Type.field` root fields:

```ts
graphqlOperations('type Query { me: User, ping: String } type User { id: ID }');
// ['Query.me', 'Query.ping']
```

SDL is read as a syntax tree and never built, so directives and types defined
elsewhere do not matter. `extend type Query` blocks and `schema { query: Root }`
renames are honoured.

## A test that keeps the file exhaustive

```ts
const report = coverage(policy, [...graphqlOperations(schema), ...restOperations]);
expect(report.uncovered).toEqual([]);
expect(report.stale).toEqual([]);
```

Get `uncovered` to zero, then turn `global.unmatched: deny` on; the test keeps
it there. For a Hono route table, `unnamedOperations(policy, app.routes, { mountedOn })`
adds what operation strings cannot: wildcard mounts and middleware are skipped.

## `unmatched: deny` on GraphQL

With `global.unmatched: deny`, with or without a `graphql:` block, `applyGraphqlPolicy`
refuses every root field of `Query`, `Mutation` and `Subscription` that no rule
names: `UNAUTHENTICATED` for an anonymous caller, `FORBIDDEN` otherwise, as
`evaluateRest` does for an unnamed path. Fields of other types are never
wrapped without a rule, and introspection (`__schema`, `__type`,
`__typename`) stays open. Without `deny`, nothing changes.

This used to fail at compile time. Documents that carried both now compile and
deny; run `coverage()` first to see what they would refuse.

## Subscriptions

`applyGraphqlPolicy` wraps `subscribe` as well as `resolve` on subscription
fields. A refused caller gets the error from `subscribe()` and no async
iterator: the field's own `subscribe` never runs. The rule is evaluated again
per event at `resolve`; there `source` is the event payload, at `subscribe` it
is the root value. A server that runs graphql-js with its own
`subscribeFieldResolver` (or `fieldResolver`) passes the same function to
`applyGraphqlPolicy`, which uses it for a guarded field with no `subscribe`
(or `resolve`) of its own.

```ts
const result = await subscribe({ schema: guarded, document });
if ('errors' in result) {
	// refused before anything was subscribed to
}
```

---
"@softistx/security": minor
---

`global.unmatched: deny` now covers GraphQL: `applyGraphqlPolicy` refuses every `Query`, `Mutation` and `Subscription` root field no rule names (`UNAUTHENTICATED` for an anonymous caller, `FORBIDDEN` otherwise), with or without a `graphql:` block, and `compilePolicy` no longer throws on a document that carries both `unmatched: deny` and a `graphql:` block. Introspection stays open. Subscription fields now have `subscribe` checked as well as `resolve`, so a denied subscription never creates its async iterator. New options `fieldResolver` and `subscribeFieldResolver` give the fallback for a guarded field with no resolver of its own; a server using execution-level resolvers must pass the same ones.

Add `coverage(policy, operations)` and `graphqlOperations(schema | sdl)` in the new `@softistx/security/policy/coverage` subpath (no Bun-only imports): which REST (`METHOD path`) and GraphQL (`Type.field`) operations are covered, public, uncovered, and which rules are stale.

Behaviour changes: a document that used to fail to compile for combining `unmatched: deny` with `graphql:` now compiles and denies uncovered root fields, and a REST-only `deny` document passed to `applyGraphqlPolicy` now denies every root field. A rule on a Subscription field is now also evaluated at `subscribe`, where `source` is the root value (at `resolve`, per event, it is the event payload), so a rule reading `source` can refuse at subscribe time.

---
"@softistx/security": minor
---

`global.unmatched: deny` now covers GraphQL: `applyGraphqlPolicy` refuses every `Query`, `Mutation` and `Subscription` root field no rule names (401-style `UNAUTHENTICATED` for an anonymous caller, `FORBIDDEN` otherwise), and `compilePolicy` no longer throws on a document that carries both `unmatched: deny` and a `graphql:` block. Subscription fields now have `subscribe` checked as well as `resolve`, so a denied subscription never creates its async iterator.

Add `coverage(policy, operations)` and `graphqlOperations(schema | sdl)` in the new `@softistx/security/policy/coverage` subpath (no Bun-only imports): which REST (`METHOD path`) and GraphQL (`Type.field`) operations are covered, public, uncovered, and which rules are stale.

Behaviour change: a document that used to fail to compile for combining `unmatched: deny` with `graphql:` now compiles and denies uncovered root fields.

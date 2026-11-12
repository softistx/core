---
"@softistx/security": minor
---

Add a `permissions` rule term (named permissions as alternatives, held when in `scope` and in the `permissions` claim when present), a backend-neutral `relations` term checked through a batched `RelationChecker` port, and `oryRelations()` in `integrations/{hono,graphql}/ory`. `keto` rules keep working as an alias and `ketoPermissions()` is now `oryRelations()` under its old name.

Type change for custom providers: `PolicyPermissions.evaluatePermissions` is now optional (a provider may supply only `checkRelations`), so code that reads it must handle `undefined`.

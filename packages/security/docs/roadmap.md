# Roadmap

A direction, not a commitment: no dates, and the version an entry shipped in is the only number.

## Now

Nothing yet.

## Next

Nothing yet.

## Later

Nothing yet.

## Not planned

- **New policy features** — the policy engine continues in [`@softistx/limix`](https://github.com/softistx/limix) ([migration guide](https://github.com/softistx/limix/blob/develop/packages/limix/docs/migrating-from-security.md)); 5.x takes security fixes only, until nothing imports it.

## Shipped

- **Standalone, public on npmjs** — 5.0 is standalone: it pulls no other `@softistx/*` package, and it is public on npmjs. A refusal is a `PolicyRefusal` that answers its own status (401, 403, 404, 503) even with no error handler, a GraphQL refusal sends its i18n key and never the rule's reason, logging is yours to pass (`logger`), `hono` is installed only when you use the Hono guard, and a typo'd top-level key in a rules file throws instead of leaving an empty policy (`x-` keys stay for YAML anchors) (5.0.0). [Migration guide](./guide/migrating-to-5.md). [#365](https://github.com/softistx/core/issues/365)
- **Remote policy** — `remotePolicy()` pulls the rules a policy server publishes as a signed compact JWS, verifies them against its JWKS or pinned trusted keys, and hot-swaps them without a restart; the last good copy is kept through an outage up to `maxStaleMs`. `policyGuard` (Hono) and `applyGraphqlPolicy` (GraphQL) take the source directly and fail closed while no policy is held: 503 for REST, `SERVICE_UNAVAILABLE` for GraphQL (4.7.0). [Guide](./guide/remote-policy.md). [#364](https://github.com/softistx/core/issues/364)
- **Unmatched deny covers GraphQL root fields** — an unmatched `deny` applies to every `Query`, `Mutation` and `Subscription` root field instead of failing at compile time, subscriptions are checked before they start, and `coverage()` reports which operations are covered, public, uncovered or stale (from a subpath that runs in a browser or an edge runtime) (4.6.0). [Guide](./guide/coverage.md). [#363](https://github.com/softistx/core/issues/363)
- **Permissions and relations terms** — a rule can require named permissions as alternatives (`permissions`, a list of alternatives that must each hold in full), and a backend-neutral `relations` term checked through a `RelationChecker` port, batched once per rung, with `oryRelations()` for Ory; existing `keto` rules keep working as an alias (4.5.0). [Guide](./guide/permissions-and-relations.md). [#362](https://github.com/softistx/core/issues/362)

Earlier changes: see [CHANGELOG.md](../CHANGELOG.md).

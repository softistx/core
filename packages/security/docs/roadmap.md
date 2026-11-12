# Roadmap

A direction, not a commitment: no dates, and the version an entry shipped in is the only number.

## Now

- **5.0.0: installs without registry credentials** — no dependency on the internal shared packages (a local claims key, a `PolicyRefusal` error that replaces the shared exception class, an optional `logger`), unknown top-level keys of a rules document throw (`x-` keys stay for YAML anchors), and a public npm publish. Breaking: code that catches the old exception type moves to `PolicyRefusal`, and typo'd top-level keys must be fixed. [#365](https://github.com/softistx/nxgt-core/issues/365)

## Next

Nothing yet.

## Later

Nothing yet.

## Not planned

Nothing yet.

## Shipped

- **Remote policy** — `remotePolicy()` pulls the rules a policy server publishes as a signed compact JWS, verifies them against its JWKS or pinned trusted keys, and hot-swaps them without a restart; the last good copy is kept through an outage up to `maxStaleMs`. `policyGuard` (Hono) and `applyGraphqlPolicy` (GraphQL) take the source directly and fail closed while no policy is held: 503 for REST, `SERVICE_UNAVAILABLE` for GraphQL (4.7.0). [Guide](./guide/remote-policy.md). [#364](https://github.com/softistx/nxgt-core/issues/364)
- **Unmatched deny covers GraphQL root fields** — an unmatched `deny` applies to every `Query`, `Mutation` and `Subscription` root field instead of failing at compile time, subscriptions are checked before they start, and `coverage()` reports which operations are covered, public, uncovered or stale (from a subpath that runs in a browser or an edge runtime) (4.6.0). [Guide](./guide/coverage.md). [#363](https://github.com/softistx/nxgt-core/issues/363)
- **Permissions and relations terms** — a rule can require named permissions as alternatives (`permissions`, a list of alternatives that must each hold in full), and a backend-neutral `relations` term checked through a `RelationChecker` port, batched once per rung, with `oryRelations()` for Ory; existing `keto` rules keep working as an alias (4.5.0). [Guide](./guide/permissions-and-relations.md). [#362](https://github.com/softistx/nxgt-core/issues/362)

Earlier changes: see [CHANGELOG.md](../CHANGELOG.md).

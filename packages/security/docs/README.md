# `@softistx/security` docs

The policy engine continues in [`@softistx/limix`](https://github.com/softistx/limix): see the [migration guide](https://github.com/softistx/limix/blob/develop/packages/limix/docs/migrating-from-security.md). These pages describe 5.x, which takes security fixes only.

- [Migrating to 5.0](./guide/migrating-to-5.md): every breaking change from 4.x, with before and after code.
- [Permissions and relations](./guide/permissions-and-relations.md): the `permissions` and `relations` rule terms, `RelationChecker`, `oryRelations()`.
- [Coverage](./guide/coverage.md): `coverage()` and `graphqlOperations()`, unmatched `deny` on GraphQL root fields and subscriptions.
- [Restricted profile](./guide/restricted-profile.md): `parseRules(raw, { profile: 'restricted' })`, `RestrictedRulesError`, `PolicySource`.
- [Remote policy](./guide/remote-policy.md): `remotePolicy()`, `filePolicyStore`, signed rules, the last good copy.
- [Troubleshooting](./troubleshooting.md): every error, headed by its message.
- [Roadmap](./roadmap.md): what is coming.

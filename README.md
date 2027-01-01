# core

The shared `@softistx/*` packages, in one place, published **publicly to npmjs**
(`@softistx` scope; formerly `@nxgt/*`).

These packages used to live twice — once in the consumer monorepo's `packages/` and
once in another application monorepo's `packages/` — as forks under the same names. A fix made
on one side was re-made by hand on the other, or never made at all. This
repository is the single copy.

## Packages

| Package | What it is |
| --- | --- |
| `@softistx/shared-logging` | Winston logger, Hono request logging |
| `@softistx/shared-openapi` | Shared OpenAPI 3.2 components and codegen |
| `@softistx/dns` | A `DnsProvider` interface and a Cloudflare implementation: find a zone, list, create and update records, no delete |
| `@softistx/dedupe` | Find records held twice: typo tolerant matching with reasons, blocking keys, dismissed pairs, merge and undo through ports |
| `@softistx/i18n` | Message catalogues, ICU formatting, `LocaleKey` |
| `@softistx/i18n-vue` | Checked ICU catalogues, `t` typed in Vue templates, a reactive locale, a Vite plugin and a Nuxt module |
| `@softistx/shared` | Domain types, the two principal shapes, helpers |
| `@softistx/shared-exceptions` | `CustomException` and `ErrorCode` |
| `@softistx/shared-mongo` | Mongoose, CRUD, migrations, audit, pagination |
| `@softistx/shared-storage` | MinIO / S3 and GridFS |
| `@softistx/shared-events` | Event payloads and BullMQ queue plumbing |
| `@softistx/shared-hono` | Hono app factory, auth, `openapi-fetch`, MCP |
| `@softistx/shared-graphql` | Yoga / federation, shared SDL, `@permission`, `@authenticated(type:)` |
| `@softistx/security` | Policy engine — REST and GraphQL evaluators (security fixes only; succeeded by [`@softistx/limix`](https://github.com/softistx/limix)) |

Each package's `README.md` is its page on the registry: what it is, which subpaths it
exports, how to use it, and what will bite a consumer. Read that page, not
this table, before importing.

## Layering

```
shared-logging   shared-openapi   shared-events   i18n   i18n-vue   dedupe   (no internal dependencies)

package             depends on
shared-exceptions   i18n
shared              shared-logging, shared-events
shared-mongo        shared, shared-exceptions, i18n, shared-logging
security            shared, shared-exceptions, shared-logging
shared-storage      shared-mongo, shared, shared-exceptions, i18n, shared-logging
shared-hono         shared-mongo, security, shared, shared-exceptions, i18n, shared-logging
shared-graphql      shared-mongo, security, shared, shared-exceptions, i18n, shared-logging
```

Each row is a package's direct `@softistx/*` dependencies, and names only rows
above it. The manifests are the source of truth:
`grep -n '"@softistx/' packages/*/package.json`.

`shared-graphql` sits with the application layer.
`@nxgt/openapi-codegen` and `@nxgt/datasource-rest` moved to
[softistx/nxgt-http](https://github.com/softistx/nxgt-http) on 2026-09-14,
with their history, next to the HTTP client and the Hono runtime the
generated code binds to. There are no cycles and there must not be one.

## Consuming them

A consumer needs nothing at all — no `.npmrc`, no token, no registry
configuration:

```bash
bun add @softistx/shared-mongo
```

Every package is public on npmjs: install it with no `bunfig.toml` scope entry and no token. Publishing runs in CI only (`publish.yml`, org secret `NPM_TOKEN`), from a tag.

`stx-sdk`, `@nxgt/material` and `@nxgt/map` live in their own repositories and
are also public on npmjs. They are not packages of this repo. `@nxgt/material`
vendors Font Awesome Pro; treat the licence as load-bearing even though the
tarball is public.

## Working on a package

```bash
bun install
bun run build        # every package; `exports` points at dist/
bun run typecheck
bun run test         # one process per package, then the scripts/ specs; never bare `bun test`
```

To try a change from a consuming repo without publishing, build the package and
`bun link` it there. See `docs/agents/releasing.md` for the loop and its traps.

## Claude Code plugin

The `core` plugin (`plugins/core`, listed by the softistx/plugins marketplace)
gives an agent the `use-core` skill and an upgrade assistant. Its
`references/packages.md` is generated: run `bun run plugins:index` after a
change to a package's description, exports, peers or `docs/`.

## Releasing

Changesets, independent versions per package:

```bash
bun changeset        # describe the change, pick the bump
```

Merging to `develop` opens a "Version Packages" pull request; merging *that*
publishes nothing; a tag on the merged commit does (`publish.yml`, to npmjs only).

## License

[MIT](LICENSE), for every package.

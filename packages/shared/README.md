# @softistx/shared

The foundation layer: domain types, the two principal shapes, helpers, mail and
scheduling, and the caching middleware. Everything above it in the layering
depends on it, so it depends on as little as possible — `@softistx/shared-events`
and `@softistx/shared-logging` only.

## Install

```bash
bun add @softistx/shared
```

Private, on npm.softistx.com: add the `@softistx` scope to `bunfig.toml`, with the registry token (`NPM_REGISTRY_TOKEN`):

```toml
[install.scopes]
"@softistx" = { url = "https://npm.softistx.com/", token = "$NPM_REGISTRY_TOKEN" }
```

TypeScript is a peer:
`^6.0.3 || ^7.0.0`, the same range in every `@softistx/*` package, so the set
installs with either.

## Subpaths

| Subpath | What is in it |
| --- | --- |
| `@softistx/shared` | the aggregate surface (events core, logging, caching, consts, helpers, models, types) |
| `@softistx/shared/helpers` | string, object, date, jwt, pkce, password, redis, pagination, sort, … |
| `@softistx/shared/models` | domain models and their Zod schemas (`Principal`, filters, events, user) |
| `@softistx/shared/types` | `TokenPrincipal`, mailer, path and permission types |
| `@softistx/shared/caching` | the HTTP cache middleware |

The root re-exports `@softistx/shared-events/core` and `@softistx/shared-logging`.
Import a subpath when you want one surface and not the others.

## Two principals, on purpose

`Principal` (from `@softistx/shared/models`, also on the root) is the caller as the
gateway's `X-User-*` headers describe them — `id`, `username`, `authorities`.
`USER_HEADERS` is the header map that middleware reads to build it.

`TokenPrincipal` (from `@softistx/shared/types`) is the caller as an access token
describes them — `sub`, `uid`, `scope`, `roles`.

They are different sets of fields from different sources, and both are in
production: one consumer's services read the first, another consumer's the second. Do not
"unify" them. A class that reads more than `name` says which one it means
through a type parameter (`MongoCrudService<…, TokenPrincipal>`).

This is also the one package that may `import … from 'mongoose'` directly: it
declares mongoose itself and is the layer `@softistx/shared-mongo` builds on.
Everywhere else, mongoose comes from `@softistx/shared-mongo`.

## Helpers

`@softistx/shared/helpers` is the kitchen drawer. The names that have bitten
people:

| Helper | What it is for |
| --- | --- |
| `toObjectId` / `toObjectIds` | convert a string to an ObjectId |
| `cleanObject` | strip undefined before a Mongo write |
| `pick` / `omit` | a copy with only, or without, some keys; the input is left as it is |
| `isScopeAuthority` | SCOPE_* vs role/permission, for confidential clients |
| `buildSort` / `SortDirection` | REST sort vocabulary — not the GraphQL one in `@softistx/shared-mongo/filters` |

## Things that bite

- **`Principal` and `TokenPrincipal` are not aliases.** Importing the wrong
  one typechecks until you read `id` vs `uid`.
- **The root re-exports logging.** Importing `@softistx/shared` constructs the
  default `logger` and therefore needs `logs/` to exist. Import
  `@softistx/shared/helpers` or `@softistx/shared/types` when you do not want that.

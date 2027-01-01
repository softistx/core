---
name: use-core
description: >-
  Wire and use the packages of softistx/core in an application: pick the package
  by need (DNS records, duplicate records, .env generation, message catalogues, Vue or Nuxt i18n,
  the security rules engine, and the shared-* service libraries: errors,
  logging, Mongoose, events, storage, OpenAPI, Hono, GraphQL), respect the
  layering and read what each package ships. This is the index: the packages
  ship the detail. Use when an app depends on any of @softistx/dns, dedupe, env, i18n,
  i18n-vue, security or shared-*, when it imports one, or when an error mentions
  CustomException, DnsProviderError or a security policy.
---

# Using the core packages

`references/packages.md` lists every package, entry point, peer and shipped
page. Read the package's `node_modules/<name>/README.md` and `docs/` before
writing code: they match the installed version. A version released before its
`docs/` shipped has only the README. This skill only routes.

## Pick the package

| Need | Package |
| --- | --- |
| Create or update DNS records at a provider (never delete) | `@softistx/dns` |
| Find records held twice, score a pair, remember dismissed ones, merge two records and undo | `@softistx/dedupe` |
| Generate a `.env` from `.env.example` | `@softistx/env` |
| Message catalogues with ICU formatting | `@softistx/i18n` |
| The same in Vue or Nuxt | `@softistx/i18n-vue` |
| Thrown errors, error codes, statuses | `@softistx/shared-exceptions` |
| Winston logger and request logging | `@softistx/shared-logging` |
| Domain types, principals, helpers, caching middleware | `@softistx/shared` |
| Event payloads and queues shared by producers and consumers | `@softistx/shared-events` |
| Mongoose services, filters, pagination, audit, migrations | `@softistx/shared-mongo` |
| MinIO and S3 object storage | `@softistx/shared-storage` |
| OpenAPI components and codegen helpers | `@softistx/shared-openapi` |
| Hono error handler, auth, rate limit, MCP | `@softistx/shared-hono` |
| Yoga and Hono GraphQL wiring, subgraphs, scalars, uploads | `@softistx/shared-graphql` |
| A YAML or JSON rules engine already in use | `@softistx/security` |

## Before choosing

- These are service libraries of one generation of the stack. A new application
  follows the stack its own repository states: do not add a `shared-*` package
  to it because it exists.
- `@softistx/security` takes security fixes only. New rules go to
  `@softistx/limix`; its README links the migration guide.

## Traps

- Layering is one way: `shared-logging`, `i18n` and `shared-events` at the
  bottom, `shared-hono` and `shared-graphql` at the top. A lower package never
  imports a higher one.
- A thrown error carries a translation key, not a sentence; the boundary that
  renders it picks the language.
- Caller identity headers are trusted only from a declared gateway: read the
  auth section of `shared-hono` and `shared-graphql` before wiring a guard.
- Upgrading `shared-hono` or `shared-graphql` across a major: each ships a
  migration guide under `docs/guide/`.

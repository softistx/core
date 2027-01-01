# AGENTS.md

Instructions for any coding agent working in `core`.

This file holds what every task needs. The rest is in `docs/agents/`, one file
per topic (table at the end): read the file a row names before the work it
covers.

## What this repository is

The shared `@softistx/*` packages that the two consumer repositories both
depend on. Until 2026-09-06 each monorepo carried its own copy under
`packages/`, and the copies had forked: `shared-mongo` differed by ~1430 lines,
`shared` by ~260. This repository is the single copy, published publicly to npmjs (owner, 2026-11-19) under
the `@softistx` scope; until 2026-11-05 they were `@nxgt/*` on the public npm
registry.

"The consumer monorepo" is this file's name for the one private repository, beside `nxgt-federation`, that consumes these packages. No private application name appears anywhere in this repository, nor an internal name for the set of applications ("the parc", "the estate") (owner, 2026-10-11): use generic wording such as "the consumer monorepo" or "the applications that use these packages". Repository names under `nxgt-*` are fine.

It holds fifteen packages: the nine extracted from the consumer monorepo, the two
that existed only in `nxgt-federation` — `shared-events`, `shared-graphql` —
`env`, written here on 2026-09-22 and the first with a `bin`, and `i18n-vue`,
written here on 2026-09-27 from the Vue layer of nxgt-mail's
`@nxgt/mail-i18n`, and the first with `.vue` files and a Nuxt module, and `dns`, written here on
2026-11-02 (a `DnsProvider` interface and a Cloudflare implementation), and
`dedupe`, written here for finding records held twice. A
third from `nxgt-federation`, `datasource-rest`, moved to `softistx/nxgt-http`
on 2026-09-14, with its history. `openapi-codegen`, written here and published
from here at 0.1.0, followed it there the same day: its releases from 0.2.0 on
come from nxgt-http.

Nothing here imports application code. The dependency runs one way: apps depend
on these packages, never the reverse.

## Rules every repository shares

Worktrees, integration branches, commits, merges and releases, questions to
the owner and how sessions work together are the owner's global rules, in
`~/.claude/CLAUDE.md`; they are not restated here. What follows is
`core`'s own.

## Layering

There are no cycles and there must not be one: a package depends only on rows
above it, and the manifests are the source of truth. `env` has no dependency at
all. The graph and the sibling range rule: `docs/agents/layering.md`.

## Commands

```sh
bun install
bun run build             # first: `exports` points at dist/
bun run typecheck         # every package, scripts and declarations
bun run test              # one process per package, then scripts/; never bare `bun test`
bun run check             # Biome; `bun biome check --write` fixes
bun run lint              # biome lint and the floating-promise rule
bun run changeset:status  # a change under packages/ needs a changeset
bun run verify:artifacts  # packs and installs as a consumer does
```

## Rules for every task

- A wall of `TS2307` on `@softistx/*` is an unbuilt tree: run `bun run build`.
- A build that exits 0 is not evidence the artifact loads:
  `bun run verify:artifacts` is.
- Every `export * from '<external package>'` lives in a file listed in the
  package's `nxgt.entrypoints`.
- A sibling is depended on by `workspace:^`, never `workspace:*`; a sibling peer
  is also a devDependency.
- A required peer that is on no registry is never declared.
- `typescript` is a peer `^6.0.3 || ^7.0.0`, widened in every package together;
  a shipped file never touches `ts.*` at module scope.
- A caller is never read from what the client writes alone.
- An asset is shipped only if it is outside `dist` and named in `files`.
- Mongoose is imported from `@softistx/shared-mongo` in every package above it;
  `shared` is the one exception.
- Biome: tabs, single quotes. A script is a TypeScript file run by Bun, not a
  `.sh`.
- A field added to a shared schema is followed to the code that consumes it, in
  the same change.
- A package's `README.md` is public: no private application name.
- Publishing is `publish.yml`, from a tag, to public npmjs only, never from a
  laptop. No `.npmrc`.
- A fix in a package is a release before it is a consumer PR.
- Code kept twice is deliberate: do not merge it, and change every copy the
  reason applies to.

## Before you touch X, read Y

| Before you | Read |
| --- | --- |
| add a package, add or move a dependency or a sibling range | `docs/agents/layering.md` |
| edit `build.ts`, an entry point or subpath, a hand-written `.d.ts`, an `export * from`, or meet a declaration error (TS2883, TS2307) | `docs/agents/build.md` |
| edit `verify:artifacts` or `scripts/artifacts/`, add a `test/declarations/` case, change a package's `files` or `exports`, or it fails | `docs/agents/verify-artifacts.md` |
| add or change a peer, an optional peer or a bin, or bump `stx-sdk`, `graphql` or `@nxgt/ory-sdk` | `docs/agents/peers.md` |
| change the `typescript` range, use the compiler API, or change how typecheck or lint runs | `docs/agents/typescript.md` |
| edit `.github/workflows/`, `scripts/newest-peers.ts`, or read a red CI job | `docs/agents/ci.md` |
| edit `scripts/publish.ts` or `publishConfig`, handle an npm token, or a publish fails | `docs/agents/publishing.md` |
| write a changeset, release, publish for the first time, add a package (`LICENSE`), or try a change in a consumer | `docs/agents/releasing.md` |
| ship a non-JavaScript file, or add or use a GraphQL directive | `docs/agents/graphql-and-assets.md` |
| change how a caller is authenticated or read (`useAuth`, `currentUser`, `oryAuth`, gateway headers) | `docs/agents/gateway-trust.md` |
| merge, simplify or edit code that looks duplicated, or a script copied from another repository | `docs/agents/duplication.md` |
| write a script, a shared schema field, a README or `docs/` page, or a `.vue` file | `docs/agents/conventions.md` |
| run or add tests, or read a failing or skipped suite | `docs/agents/testing.md` |

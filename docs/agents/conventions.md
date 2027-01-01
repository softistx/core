# Conventions

## Conventions

Inherited from both monorepos and unchanged:

- **Mongoose is imported from `@softistx/shared-mongo`**, never directly from
  `mongoose`, in every package above it in the layering (`docs/agents/layering.md`). `shared` is the one
  exception: it declares `mongoose` directly and is the layer `shared-mongo`
  builds on.
- Biome for formatting and linting: tabs, single quotes. `bun biome check
  --write` before committing. In a `.vue` file Biome reads the `<script>` and
  not the `<template>`, so it reports a binding used only in the template as
  unused: `biome.json` turns `noUnusedVariables` and `noUnusedImports` off for
  `**/*.vue`, and `vue-tsc` is what checks them.

Established here, and applying to all four repositories:

- **A script is a TypeScript file run by Bun, using Bun Shell — not a `.sh`.**
  `scripts/publish.ts` and `scripts/verify-artifacts.ts` are the references:
  `$` gives you the pipes and globs that made shell worth using, and everything
  around them is a typed language with real arrays, real errors and a stack
  trace. Repository chores are full of data — manifests, versions, tarball
  contents, registry answers — and bash is the wrong language for data. The
  skill is `write-a-repo-script`.
- **A published schema is a promise, and the runtime has to keep it.**
  `@softistx/shared-openapi` shipped a `sort` on the generic `SearchRequest`, plus
  `SortField` / `SortOrder` / `SortDirection`, for a paginator that has never
  read `sort` — `cursorPaginate` orders by `_id`, because the cursor *is* the
  `_id`. Twenty-three endpoints in the consumer monorepo documented sorting and discarded it, and
  no build, lint or test could see it: the parameter type-checked, validated,
  and went nowhere. When you add a field to a shared schema, follow it to the
  code that consumes it in the same change, or do not add it.
- **A package's `README.md` is its page on the registry.** It is published, and it is
  read by someone who has never seen this repository and does not know the
  private applications that consume it. Organize by section, each with a
  concise copy-paste example; never name a private app, a private monorepo,
  or an internal name for the set of applications there (see the rule on
  private names in `AGENTS.md`). The long version
  is the package's `docs/` folder, named in `files` — `env`, `i18n-vue`, `shared-graphql` and `shared-hono` have one;
  the `nxgt-docs` agents write it: guide pages with the
  detail and an example for each point, `troubleshooting.md` headed by the
  exact error a consumer sees, and `roadmap.md`, with no dates. The bar is
  `keep-docs-current`. Ten of the twelve shipped `bun init` boilerplate
  until 2026-09-06, five of those under the wrong package name.

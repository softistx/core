# Shipped assets and GraphQL directives

## An asset is only shipped if it is outside `dist`

`bun build` bundles code. Nothing else lands in `dist`, so a `.graphqls`, a
YAML file or a font that only exists under `src/` is simply absent from the
tarball — and inside this workspace nothing notices, because `@softistx/*` resolves
to `src/`. `@softistx/shared-graphql` published its resolvers without the SDL they
resolve for two releases; the first consumer to install it from the registry
died on `Unknown type: "Void"`.

Assets live in their own top-level directory, named in `files`: `graphql/` for
`@softistx/shared-graphql`, `openapi/` for `@softistx/shared-openapi`.

A path a consumer globs must resolve against the **package root**, not against
a fixed depth from the calling file: the bundle is `dist/index.js`, the source
is `src/utils/schema.utils.ts`, and no single relative path serves both. See
`SHARED_SCHEMA_PATH`, which walks up to the nearest `package.json`.

## A shipped directive is not a composed directive

`@permission` is declared in
`graphql/directives/permission.graphqls`, inside the
`graphql/**/*.graphqls` glob `SHARED_SCHEMA_PATH` already exposes — not in
`SHARED_TYPE_DEFS`. That is the difference between a subgraph seeing it and
not: `health` and `platform` build through `buildSubgraphSchema` and never load
`SHARED_TYPE_DEFS`, so a declaration put there would be invisible to exactly
the schemas most likely to want it next.

Shipping the SDL is enough for a **standalone** Yoga schema. It is **not**
enough for a subgraph that federation composes. The day `@permission` is used
in `health` or `platform`, rover needs both:

- `@composeDirective(name: "@permission")` in that subgraph, and
- the directive named in the subgraph's own `@link` import list.

Without them the composition **drops it silently** — the supergraph SDL comes
out valid, the field loses its check, and nothing fails. Nobody is doing this
today; `apps/supergraph/supergraph.yaml` composes only those two subgraphs and
neither carries a `@permission`. Read this before the first one does.

`@authenticated` goes the other way: federation owns that name, with no
argument, and a subgraph imports federation's declaration. So the `type:`
form (`AUTHENTICATED_DIRECTIVE_SDL`) lives in `SHARED_TYPE_DEFS` and not in
`graphql/`, `FEDERATION_DIRECTIVES` keeps federation's shape, and
`applyAuthenticated` reads a declaration without `type` as "any caller".

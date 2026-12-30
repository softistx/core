# @nxgt/shared-openapi

## 2.2.3

### Patch Changes

- [#509](https://github.com/softistx/core/pull/509) [`cfcd502`](https://github.com/softistx/core/commit/cfcd5021c53fd2db33c2627c9762e0a47afeeb5a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The declarations now resolve under `moduleResolution: "nodenext"`: their
  relative imports end in `.js`. Nothing in the API changes.

## 2.2.2

### Patch Changes

- [`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publish the package publicly on npmjs: `publishConfig.access` is now `public` and the repository is open source.

## 2.2.1

### Patch Changes

- [#435](https://github.com/softistx/nxgt-core/pull/435) [`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publishes publicly to npmjs: `publishConfig` is now `{ registry: "https://registry.npmjs.org", access: "public" }`. An app that still maps `@softistx` to npm.softistx.com keeps installing unchanged, since that registry proxies npmjs.

## 2.2.0

### Minor Changes

- [#356](https://github.com/softistx/nxgt-core/pull/356) [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/shared-openapi` (npm) to `@softistx/shared-openapi` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared-openapi` with `@softistx/shared-openapi` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:
  
  ```toml
  [install.scopes]
  "@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
  ```
   `@nxgt/shared-openapi` gets no new version.

## 2.1.3

### Patch Changes

- [#297](https://github.com/softistx/nxgt-core/pull/297) [`4689cd5`](https://github.com/softistx/nxgt-core/commit/4689cd58d5a990e440bafaeb0a44d00997546df6) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package ships a `docs/` folder with a troubleshooting page: one entry per message a consumer can hit, headed by the exact text, with when it happens, why, and the fix. The README links it.

## 2.1.2

### Patch Changes

- [#289](https://github.com/softistx/nxgt-core/pull/289) [`3e85f06`](https://github.com/softistx/nxgt-core/commit/3e85f064cc367c2caf6463f785a4cc7fbc4af4e7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `generateOpenapiTS` and `defineHeyApiConfig` name the optional peer they need when it is not installed (`openapi-typescript`, `@hey-api/openapi-ts`) and how to install it, instead of the runtime's bare `Cannot find package`. The original error is kept as `cause`.

## 2.1.1

### Patch Changes

- [#284](https://github.com/softistx/nxgt-core/pull/284) [`65d896e`](https://github.com/softistx/nxgt-core/commit/65d896ec06f6988f4123ed49459fbc612cfb61f5) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@hey-api/openapi-ts` and `openapi-typescript` are optional peers. Installing `@nxgt/shared-openapi` next to TypeScript 6 or 7 with npm failed with `ERESOLVE`, because `openapi-typescript` declares `typescript ^5.x`, even for a consumer that only `$ref`s the YAML. Only a consumer that generates clients installs them now. Both are already loaded only when a codegen helper is called.

## 2.1.0

### Minor Changes

- [#243](https://github.com/softistx/nxgt-core/pull/243) [`1e800f2`](https://github.com/softistx/nxgt-core/commit/1e800f22b339b26f2c060391f0cf2f8deae70a1c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Importing `@nxgt/shared-openapi` no longer throws where `typescript` resolves to TypeScript 7. The package loaded `openapi-typescript`, `@hey-api/openapi-ts` and `typescript` at module scope, and all three need TypeScript's compiler API, which TypeScript 7 does not ship; they are now loaded when `generateOpenapiTS` or `defineHeyApiConfig` is called. Under TypeScript 6 nothing changes. Under TypeScript 7 the package imports, and both helpers reject with an error naming the TypeScript found and the fix: run the codegen where `typescript` resolves to `^6.0.3`. The `typescript` peer now accepts TypeScript 7 as well as 6 (`^6.0.3 || ^7.0.0`), the same range as every `@nxgt/*` package, so the set installs with either.

## 2.0.2

### Patch Changes

- [#85](https://github.com/softistx/nxgt-core/pull/85) [`4704393`](https://github.com/softistx/nxgt-core/commit/4704393e3e980e05002d1da52c84055e53fa5c38) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Licensed MIT: the package ships a LICENSE file. It was `UNLICENSED` before, which gave no one the right to use it.

## 2.0.1

### Patch Changes

- [#57](https://github.com/softistx/nxgt-core/pull/57) [`1154ac6`](https://github.com/softistx/nxgt-core/commit/1154ac642f4a0dd843f78f7637150b0fa7ec87dc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship complete npm pages for every package.
  
  Each README now has the same shape — what it is, install, subpaths, usage,
  then the traps — and covers the public API a consumer actually imports,
  not just the one-line summary. `@nxgt/security` keeps the engine, keto,
  unmatched, GraphQL wrapper and integrations; it drops only the in-monorepo
  paths and the Oathkeeper paragraph that no longer name anything.

## 2.0.0

### Major Changes

- [#20](https://github.com/softistx/nxgt-core/pull/20) [`c5b8313`](https://github.com/softistx/nxgt-core/commit/c5b83135d2b6d361b6ddeb45b9ae2b09bb8445c8) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Drop the sort vocabulary from the shared OpenAPI components.
  
  `SearchRequest` advertised a `sort` array, and `SortField`, `SortOrder` and
  `SortDirection` shipped to describe it. Nothing ever honoured it. The paginator
  every one of those bodies feeds is `Model.cursorPaginate` in
  `@nxgt/shared-mongo`, which orders by `_id` and never reads `sort` — the cursor
  *is* the `_id`. Twenty-three endpoints across six services of the consumer monorepo took the
  parameter, documented it, and threw it away; five of them went as far as
  building a Mongo sort object before dropping it on the floor.
  
  `SearchRequest` now carries `filter` alone, and the three sort schemas are
  deleted.
  
  A consumer that `$ref`s any of the four must remove the reference — with
  `no-unused-components: error`, Redocly will point at every one. A consumer that
  sends `sort` in a request body validated with `.strict()` now gets a 400 instead
  of a silently unsorted page, which is the point.
  
  Add the schemas back the day a paginator honours them, with compound cursors,
  next to the code that reads them.

## 1.2.2

### Patch Changes

- [#17](https://github.com/softistx/nxgt-core/pull/17) [`f1829a2`](https://github.com/softistx/nxgt-core/commit/f1829a2f2284e216a7f786e5d3698c4743797a1a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Write a real README for every package.
  
  The README is in `files`, so it is the package's page on npmjs — the first
  thing anyone outside these repositories reads. Ten of the twelve shipped the
  `bun init` boilerplate ("To run: `bun run src/index.ts`", which is not how a
  library is used), and five of those carried the **wrong package name** in the
  heading: `@nxgt/shared-logging` announced itself as `@nxgt/shared`,
  `@nxgt/shared-graphql` as `@nxgt/shared-exceptions`.
  
  Each now says what the package is, tables its subpaths, and names what will
  bite a consumer — `SHARED_SCHEMA_PATH` rather than a path into `src/`, `code`
  against `errorCode`, why mongoose must be imported from `@nxgt/shared-mongo`,
  which principal shape a context carries.

## 1.2.1

### Patch Changes

- [#14](https://github.com/softistx/nxgt-core/pull/14) [`c3b40bd`](https://github.com/softistx/nxgt-core/commit/c3b40bddd24a0843d4e1826935c66a378100e98e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Depend on siblings by range, not by exact version.
  
  `workspace:*` publishes as the exact version, so `@nxgt/shared-hono@1.0.2`
  demanded `@nxgt/shared-mongo@1.0.0` while the consuming app's own `^1.0.0`
  resolved to `1.1.0`. Both landed in the tree, each registered the `Audit` and
  `Migration` Mongoose models, and the second threw `OverwriteModelError` — 52
  failing specs in nxgt-federation, and two copies of the package in
  the consumer monorepo already.
  
  Internal dependencies are now `workspace:^`, which publishes as a caret range
  and dedupes. `verify-artifacts.ts` fails on an exact sibling pin so this cannot
  come back.

## 1.2.0

### Minor Changes

- [#6](https://github.com/softistx/nxgt-core/pull/6) [`a8fd880`](https://github.com/softistx/nxgt-core/commit/a8fd880a60f8c326b00847f188f7cf95e71b63d0) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `CursorPageInfo` declares `startCursor` and `endCursor` as nullable, which is
  what the API actually returns. `@nxgt/shared-mongo`'s `cursorPaginate` answers
  `null` for both on an empty page — it has always done so — while this schema
  promised a string or nothing. Every client generated from it was wrong about
  the one case it is most likely to meet, and no consumer noticed because the
  mismatch only surfaces where a route's return type is annotated.

## 1.1.0

### Minor Changes

- [#3](https://github.com/softistx/nxgt-core/pull/3) [`7631c60`](https://github.com/softistx/nxgt-core/commit/7631c6086304f388f96713276edc4c9bdf9ef3ef) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package now ships its `openapi/` fragments, not just `dist/`. They are half
  of what it is for: 296 spec files in the consumer monorepo `$ref` into
  `openapi/components/**` by relative path, and with the tarball carrying only
  `dist/` there was nothing for them to point at once the packages moved out of
  the monorepo. 56 files, 224 KB.

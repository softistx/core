# @nxgt/shared-events

## 1.2.7

### Patch Changes

- [#509](https://github.com/softistx/core/pull/509) [`cfcd502`](https://github.com/softistx/core/commit/cfcd5021c53fd2db33c2627c9762e0a47afeeb5a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The declarations now resolve under `moduleResolution: "nodenext"`: their
  relative imports end in `.js`. Nothing in the API changes.

## 1.2.6

### Patch Changes

- [#504](https://github.com/softistx/core/pull/504) [`7ede6b7`](https://github.com/softistx/core/commit/7ede6b7cda7ac852c5f7a01a41e7c1b074187245) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship a docs/ folder (guides and troubleshooting) and correct the README.

- [#506](https://github.com/softistx/core/pull/506) [`408bb31`](https://github.com/softistx/core/commit/408bb315205de16e47310c091b96ff45877876d3) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Drop the `bunqueue` dependency, which nothing imported.

## 1.2.5

### Patch Changes

- [#501](https://github.com/softistx/core/pull/501) [`8b761ca`](https://github.com/softistx/core/commit/8b761ca49b0e4ed07b231c3aa813044fabb66190) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Raise dependency ranges: `bullmq` 6.9.1, `bunqueue` 2.10.2, `snakecase-keys` 9.1.0, `@apollo/subgraph` 2.17.2, `@hono/zod-validator` 0.9.2 and `hono-rate-limiter` 0.5.5.

## 1.2.4

### Patch Changes

- [#497](https://github.com/softistx/core/pull/497) [`a657644`](https://github.com/softistx/core/commit/a6576442f6567c95ab635f8e42ea1b760ecb61f9) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump runtime dependencies to their latest patch and minor versions (jose, bullmq, bunqueue, ioredis, graphql-ws, ws, bson, mongoose, intl-messageformat, snakecase-keys, @modelcontextprotocol/server, @apollo/subgraph).

## 1.2.3

### Patch Changes

- [`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publish the package publicly on npmjs: `publishConfig.access` is now `public` and the repository is open source.

## 1.2.2

### Patch Changes

- [#483](https://github.com/softistx/core/pull/483) [`7ea803b`](https://github.com/softistx/core/commit/7ea803bdfdfdaeb9aa899ab8e1b633ac164e2d2e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump runtime dependencies to their latest patch and minor versions (mongoose 9.13, bullmq 6.7, zod 4.6, hono 4.13.22, intl-messageformat 12.2, and others).

## 1.2.1

### Patch Changes

- [#435](https://github.com/softistx/nxgt-core/pull/435) [`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publishes publicly to npmjs: `publishConfig` is now `{ registry: "https://registry.npmjs.org", access: "public" }`. An app that still maps `@softistx` to npm.softistx.com keeps installing unchanged, since that registry proxies npmjs.

## 1.2.0

### Minor Changes

- [#356](https://github.com/softistx/nxgt-core/pull/356) [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/shared-events` (npm) to `@softistx/shared-events` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared-events` with `@softistx/shared-events` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

  ```toml
  [install.scopes]
  "@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
  ```

  `@nxgt/shared-events` gets no new version.

## 1.1.0

### Minor Changes

- [#245](https://github.com/softistx/nxgt-core/pull/245) [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Accepts TypeScript 7 as well as 6: the `typescript` peer is now `^6.0.3 || ^7.0.0`, the same range in every `@nxgt/*` package, so the set installs with either and no peer conflict. The package does not use TypeScript at runtime; its built JavaScript and declarations are checked under both. Nothing changes under TypeScript 6.

## 1.0.5

### Patch Changes

- [#124](https://github.com/softistx/nxgt-core/pull/124) [`96e4109`](https://github.com/softistx/nxgt-core/commit/96e41095f19a21b61b9d6ef220e96d7352088a94) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Entry points share one copy of what they have in common

  `build.ts` ran `Bun.build` without `splitting`, so a module imported by two
  entry points was inlined into **both** bundles. For these four packages that was
  27% of the JavaScript this workspace publishes — `@nxgt/shared-events` alone now
  emits ten shared chunks where it previously carried ten duplicates.

  No class was duplicated here, which is the only reason this is a patch and not
  an incident. The same setting in nxgt-ory gave `@nxgt/ory-sdk` two
  `OryUnavailable` classes, one per entry point, so an `instanceof` between them
  was false and nine routes answered 500 where they meant 503 — through a green
  build, a green typecheck, and a `verify:artifacts` that loaded every subpath.

  `verify:artifacts` now refuses a tarball that defines any class in more than one
  entry bundle, so the day one of these packages grows a shared class it is a
  failed check rather than a runtime surprise in a consumer.

## 1.0.4

### Patch Changes

- [#85](https://github.com/softistx/nxgt-core/pull/85) [`4704393`](https://github.com/softistx/nxgt-core/commit/4704393e3e980e05002d1da52c84055e53fa5c38) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Licensed MIT: the package ships a LICENSE file. It was `UNLICENSED` before, which gave no one the right to use it.

## 1.0.3

### Patch Changes

- [#57](https://github.com/softistx/nxgt-core/pull/57) [`1154ac6`](https://github.com/softistx/nxgt-core/commit/1154ac642f4a0dd843f78f7637150b0fa7ec87dc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship complete npm pages for every package.

  Each README now has the same shape — what it is, install, subpaths, usage,
  then the traps — and covers the public API a consumer actually imports,
  not just the one-line summary. `@nxgt/security` keeps the engine, keto,
  unmatched, GraphQL wrapper and integrations; it drops only the in-monorepo
  paths and the Oathkeeper paragraph that no longer name anything.

- [#54](https://github.com/softistx/nxgt-core/pull/54) [`4551db1`](https://github.com/softistx/nxgt-core/commit/4551db1fcde486ff3c4d8fc47763d2affd09625a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship READMEs that name the traps, not just the install.

  `@nxgt/shared-mongo` now says the REST and GraphQL filter helpers share
  names with incompatible meanings (`buildArrayFilter` is exact-match vs
  `$in`). `@nxgt/shared-storage` now says `createLazyStorage` must be a
  module-level const, `StorageService` fires an unawaited bucket check in
  its constructor, and the four `S3_*` variables default to a local MinIO
  rather than failing closed.
  `@nxgt/shared-events` now says adding an event is a release before it is
  a consumer change.

## 1.0.2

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

## 1.0.1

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

# @nxgt/shared-logging

## 2.1.5

### Patch Changes

- [#509](https://github.com/softistx/core/pull/509) [`cfcd502`](https://github.com/softistx/core/commit/cfcd5021c53fd2db33c2627c9762e0a47afeeb5a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The declarations now resolve under `moduleResolution: "nodenext"`: their
  relative imports end in `.js`. Nothing in the API changes.

## 2.1.4

### Patch Changes

- [#504](https://github.com/softistx/core/pull/504) [`7ede6b7`](https://github.com/softistx/core/commit/7ede6b7cda7ac852c5f7a01a41e7c1b074187245) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship a docs/ folder (guides and troubleshooting) and correct the README.

## 2.1.3

### Patch Changes

- [`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publish the package publicly on npmjs: `publishConfig.access` is now `public` and the repository is open source.

## 2.1.2

### Patch Changes

- [#483](https://github.com/softistx/core/pull/483) [`7ea803b`](https://github.com/softistx/core/commit/7ea803bdfdfdaeb9aa899ab8e1b633ac164e2d2e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump runtime dependencies to their latest patch and minor versions (mongoose 9.13, bullmq 6.7, zod 4.6, hono 4.13.22, intl-messageformat 12.2, and others).

## 2.1.1

### Patch Changes

- [#435](https://github.com/softistx/nxgt-core/pull/435) [`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publishes publicly to npmjs: `publishConfig` is now `{ registry: "https://registry.npmjs.org", access: "public" }`. An app that still maps `@softistx` to npm.softistx.com keeps installing unchanged, since that registry proxies npmjs.

## 2.1.0

### Minor Changes

- [#356](https://github.com/softistx/nxgt-core/pull/356) [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/shared-logging` (npm) to `@softistx/shared-logging` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared-logging` with `@softistx/shared-logging` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:
  
  ```toml
  [install.scopes]
  "@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
  ```
   `@nxgt/shared-logging` gets no new version.

## 2.0.1

### Patch Changes

- [#291](https://github.com/softistx/nxgt-core/pull/291) [`8a818b1`](https://github.com/softistx/nxgt-core/commit/8a818b173909936133db0ebe5f839b9b702fecfe) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `logger.error(error)` no longer rewrites the error's `message` with colour escape codes, and no longer throws `Attempted to assign to readonly property.` for an error whose `message` is read-only, such as the `DOMException` of an aborted fetch: the logged line is a copy of the error. The printed line is unchanged.

## 2.0.0

### Major Changes

- [#266](https://github.com/softistx/nxgt-core/pull/266) [`d35aa47`](https://github.com/softistx/nxgt-core/commit/d35aa47afaa4deef218dbfd22946d1b35d72e388) Thanks [@SteveGT96](https://github.com/SteveGT96)! - **BREAKING:** the default log label is now `app` for every logger: `createLogger` without `tag`, the default `logger`, `getLogger()` and the request logger of `loggerProvider()`. It used to be a private application's name. Set `LOG_TAG` (read when each logger is created) to keep your previous label everywhere, or pass `tag` per logger; `tag` wins over `LOG_TAG`.

## 1.1.0

### Minor Changes

- [#245](https://github.com/softistx/nxgt-core/pull/245) [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Accepts TypeScript 7 as well as 6: the `typescript` peer is now `^6.0.3 || ^7.0.0`, the same range in every `@nxgt/*` package, so the set installs with either and no peer conflict. The package does not use TypeScript at runtime; its built JavaScript and declarations are checked under both. Nothing changes under TypeScript 6.

## 1.0.5

### Patch Changes

- [#220](https://github.com/softistx/nxgt-core/pull/220) [`5e3fb97`](https://github.com/softistx/nxgt-core/commit/5e3fb97b41a79e9d64d5e4331d67c24790aa2659) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `loggerProvider()` now puts the request-scoped child logger on the Hono context instead of building it and discarding it, and the line format prints `[requestId=<id>]` after the level when the logger carries one. Lines without a `requestId` are byte-identical to before.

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

- [#53](https://github.com/softistx/nxgt-core/pull/53) [`49bb8a3`](https://github.com/softistx/nxgt-core/commit/49bb8a34c1b5002f1f5379c722379c597efe0b83) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship READMEs that name the traps, not just the install.
  
  `@nxgt/i18n` now says how `getLanguage` resolves (request, then
  `localStorage`, then `'en'`) and that `createTranslator` takes a service's
  own catalogues. `@nxgt/shared-logging` now says that importing the package
  constructs a default `logger` against `logs/` relative to the process cwd —
  a container that mounts nothing there crashes on the first import, not on
  the first `createLogger` call — and that `Logger` is this package's export
  because naming winston's type through a nested `node_modules` is TS2883.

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

# @nxgt/shared

## 1.2.7

### Patch Changes

- [#509](https://github.com/softistx/core/pull/509) [`cfcd502`](https://github.com/softistx/core/commit/cfcd5021c53fd2db33c2627c9762e0a47afeeb5a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The declarations now resolve under `moduleResolution: "nodenext"`: their
  relative imports end in `.js`. Nothing in the API changes.
- Updated dependencies [[`cfcd502`](https://github.com/softistx/core/commit/cfcd5021c53fd2db33c2627c9762e0a47afeeb5a)]:
  - @softistx/shared-events@1.2.7
  - @softistx/shared-logging@2.1.5

## 1.2.6

### Patch Changes

- [#504](https://github.com/softistx/core/pull/504) [`7ede6b7`](https://github.com/softistx/core/commit/7ede6b7cda7ac852c5f7a01a41e7c1b074187245) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship a docs/ folder (guides and troubleshooting) and correct the README.

- [#506](https://github.com/softistx/core/pull/506) [`408bb31`](https://github.com/softistx/core/commit/408bb315205de16e47310c091b96ff45877876d3) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `REGEX.ssn` matches social security numbers again: its backslashes were
  doubled, so it matched none. `VALIDATORS.ssn` of `@softistx/shared-mongo`,
  which uses it, refused every value until this release.
- Updated dependencies [[`7ede6b7`](https://github.com/softistx/core/commit/7ede6b7cda7ac852c5f7a01a41e7c1b074187245), [`408bb31`](https://github.com/softistx/core/commit/408bb315205de16e47310c091b96ff45877876d3)]:
  - @softistx/shared-events@1.2.6
  - @softistx/shared-logging@2.1.4

## 1.2.5

### Patch Changes

- [#501](https://github.com/softistx/core/pull/501) [`8b761ca`](https://github.com/softistx/core/commit/8b761ca49b0e4ed07b231c3aa813044fabb66190) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Raise dependency ranges: `bullmq` 6.9.1, `bunqueue` 2.10.2, `snakecase-keys` 9.1.0, `@apollo/subgraph` 2.17.2, `@hono/zod-validator` 0.9.2 and `hono-rate-limiter` 0.5.5.
- Updated dependencies [[`8b761ca`](https://github.com/softistx/core/commit/8b761ca49b0e4ed07b231c3aa813044fabb66190)]:
  - @softistx/shared-events@1.2.5

## 1.2.4

### Patch Changes

- [#497](https://github.com/softistx/core/pull/497) [`a657644`](https://github.com/softistx/core/commit/a6576442f6567c95ab635f8e42ea1b760ecb61f9) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump runtime dependencies to their latest patch and minor versions (jose, bullmq, bunqueue, ioredis, graphql-ws, ws, bson, mongoose, intl-messageformat, snakecase-keys, @modelcontextprotocol/server, @apollo/subgraph).
- Updated dependencies [[`a657644`](https://github.com/softistx/core/commit/a6576442f6567c95ab635f8e42ea1b760ecb61f9)]:
  - @softistx/shared-events@1.2.4

## 1.2.3

### Patch Changes

- [`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publish the package publicly on npmjs: `publishConfig.access` is now `public` and the repository is open source.
- Updated dependencies [[`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c)]:
  - @softistx/shared-events@1.2.3
  - @softistx/shared-logging@2.1.3

## 1.2.2

### Patch Changes

- [#483](https://github.com/softistx/core/pull/483) [`7ea803b`](https://github.com/softistx/core/commit/7ea803bdfdfdaeb9aa899ab8e1b633ac164e2d2e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump runtime dependencies to their latest patch and minor versions (mongoose 9.13, bullmq 6.7, zod 4.6, hono 4.13.22, intl-messageformat 12.2, and others).
- Updated dependencies [[`7ea803b`](https://github.com/softistx/core/commit/7ea803bdfdfdaeb9aa899ab8e1b633ac164e2d2e)]:
  - @softistx/shared-logging@2.1.2
  - @softistx/shared-events@1.2.2

## 1.2.1

### Patch Changes

- [#435](https://github.com/softistx/nxgt-core/pull/435) [`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publishes publicly to npmjs: `publishConfig` is now `{ registry: "https://registry.npmjs.org", access: "public" }`. An app that still maps `@softistx` to npm.softistx.com keeps installing unchanged, since that registry proxies npmjs.
- Updated dependencies [[`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82)]:
  - @softistx/shared-events@1.2.1
  - @softistx/shared-logging@2.1.1

## 1.2.0

### Minor Changes

- [#356](https://github.com/softistx/nxgt-core/pull/356) [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/shared` (npm) to `@softistx/shared` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared` with `@softistx/shared` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

  ```toml
  [install.scopes]
  "@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
  ```

  `@nxgt/shared` gets no new version.

### Patch Changes

- Updated dependencies [[`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7)]:
  - @softistx/shared-events@1.2.0
  - @softistx/shared-logging@2.1.0

## 1.1.2

### Patch Changes

- [#292](https://github.com/softistx/nxgt-core/pull/292) [`1a07baf`](https://github.com/softistx/nxgt-core/commit/1a07bafd3439c37b5f1ffda5e67d255aa466526b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `omit` returns a copy without the given keys and leaves the object passed in as it is; it used to delete the keys from that object and return it. A caller that relied on the deletion must use the returned object. The copy is a plain object of own enumerable properties, so a class instance or a Mongoose document loses its prototype: call `toObject()` on a document first. `assign`'s documentation now says what it does: it modifies `target` and returns nothing.

## 1.1.1

### Patch Changes

- [#266](https://github.com/softistx/nxgt-core/pull/266) [`949157c`](https://github.com/softistx/nxgt-core/commit/949157c3c69c3e4bde922fa5cc9cd86d6c91e68b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The README, the published type declarations and the source comments name the consumer repositories and applications generically. No code change in this entry.

- [#266](https://github.com/softistx/nxgt-core/pull/266) [`d5c1502`](https://github.com/softistx/nxgt-core/commit/d5c150211949a61ed2dd57384e048a66acfff1bb) Thanks [@SteveGT96](https://github.com/SteveGT96)! - This package's own log lines now read `[app]` by default through `@nxgt/shared-logging` 2.0.0; set `LOG_TAG` to keep your previous label.
- Updated dependencies [[`d35aa47`](https://github.com/softistx/nxgt-core/commit/d35aa47afaa4deef218dbfd22946d1b35d72e388)]:
  - @nxgt/shared-logging@2.0.0

## 1.1.0

### Minor Changes

- [#245](https://github.com/softistx/nxgt-core/pull/245) [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Accepts TypeScript 7 as well as 6: the `typescript` peer is now `^6.0.3 || ^7.0.0`, the same range in every `@nxgt/*` package, so the set installs with either and no peer conflict. The package does not use TypeScript at runtime; its built JavaScript and declarations are checked under both. Nothing changes under TypeScript 6.

### Patch Changes

- Updated dependencies [[`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc), [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc)]:
  - @nxgt/shared-events@1.1.0
  - @nxgt/shared-logging@1.1.0

## 1.0.7

### Patch Changes

- [#194](https://github.com/softistx/nxgt-core/pull/194) [`c8a1595`](https://github.com/softistx/nxgt-core/commit/c8a1595b25d062afc0322e005adcbce240eaca37) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship `@types/nodemailer` as a dependency. The built `dist/types/mailer.d.ts` imports `createTransport` from `nodemailer` to type `SendMailOptions`, but the types were only a devDependency, so a consumer with `skipLibCheck: false` got TS7016 and with `skipLibCheck: true` got `SendMailOptions` as `any`.

## 1.0.6

### Patch Changes

- [#183](https://github.com/softistx/nxgt-core/pull/183) [`750a1f7`](https://github.com/softistx/nxgt-core/commit/750a1f7a447d5c558b16ab021a612ad6ce3aedd7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Declarations changed when the repository's TypeScript config became strict (`exactOptionalPropertyTypes`, `noPropertyAccessFromIndexSignature`, `noImplicitOverride`, `noImplicitReturns`, `noUnused*`, `useDefineForClassFields`). Every change is a widening of an input type or a narrowing of an output that was always set; none breaks a consumer:
  - `@nxgt/security`: `KetoRung.message`, `KetoDeps.evaluatePermissions` and `KetoDeps.subject` accept an explicit `undefined`.
  - `@nxgt/shared`: `assign()` takes sources whose properties may be an explicit `undefined`, which it already skipped.
  - `@nxgt/shared-exceptions`: `CustomException#debugMessage` is typed `string | null | undefined`.
  - `@nxgt/shared-mongo`: every `VALIDATORS.*` result types `message` as a function, not `... | undefined`, since it was always set; the inferred schema-definition types of `audit.model` and `postal-address.model` lose a redundant `| undefined`.

  Two behaviour notes, both invisible to a typed consumer:
  - `@nxgt/shared-mongo` and `@nxgt/shared-exceptions` emit their classes with define semantics (`CustomException`, `MongoCrudService`, `MigrationRunner`, and the `*PaginationOptions` classes), so a field declared without an initialiser is now an own key holding `undefined`. `Object.keys(new OffsetPaginationOptions())` is `['filter', 'sort', 'page', 'size']` where it was `[]`.
  - `@nxgt/security`'s `compilePolicy` omits `global`, `graphql` and `compiledExpression` instead of setting them to `undefined`; every reader uses `?.` or a truthiness test.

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
- Updated dependencies [[`96e4109`](https://github.com/softistx/nxgt-core/commit/96e41095f19a21b61b9d6ef220e96d7352088a94)]:
  - @nxgt/shared-events@1.0.5

## 1.0.4

### Patch Changes

- [#85](https://github.com/softistx/nxgt-core/pull/85) [`4704393`](https://github.com/softistx/nxgt-core/commit/4704393e3e980e05002d1da52c84055e53fa5c38) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Licensed MIT: the package ships a LICENSE file. It was `UNLICENSED` before, which gave no one the right to use it.
- Updated dependencies [[`4704393`](https://github.com/softistx/nxgt-core/commit/4704393e3e980e05002d1da52c84055e53fa5c38)]:
  - @nxgt/shared-events@1.0.4
  - @nxgt/shared-logging@1.0.4

## 1.0.3

### Patch Changes

- [#57](https://github.com/softistx/nxgt-core/pull/57) [`1154ac6`](https://github.com/softistx/nxgt-core/commit/1154ac642f4a0dd843f78f7637150b0fa7ec87dc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship complete npm pages for every package.

  Each README now has the same shape — what it is, install, subpaths, usage,
  then the traps — and covers the public API a consumer actually imports,
  not just the one-line summary. `@nxgt/security` keeps the engine, keto,
  unmatched, GraphQL wrapper and integrations; it drops only the in-monorepo
  paths and the Oathkeeper paragraph that no longer name anything.
- Updated dependencies [[`1154ac6`](https://github.com/softistx/nxgt-core/commit/1154ac642f4a0dd843f78f7637150b0fa7ec87dc), [`4551db1`](https://github.com/softistx/nxgt-core/commit/4551db1fcde486ff3c4d8fc47763d2affd09625a), [`49bb8a3`](https://github.com/softistx/nxgt-core/commit/49bb8a34c1b5002f1f5379c722379c597efe0b83)]:
  - @nxgt/shared-logging@1.0.3
  - @nxgt/shared-events@1.0.3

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
- Updated dependencies [[`f1829a2`](https://github.com/softistx/nxgt-core/commit/f1829a2f2284e216a7f786e5d3698c4743797a1a)]:
  - @nxgt/shared-events@1.0.2
  - @nxgt/shared-logging@1.0.2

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
- Updated dependencies [[`c3b40bd`](https://github.com/softistx/nxgt-core/commit/c3b40bddd24a0843d4e1826935c66a378100e98e)]:
  - @nxgt/shared-events@1.0.1
  - @nxgt/shared-logging@1.0.1

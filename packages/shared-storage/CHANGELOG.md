# @nxgt/shared-storage

## 1.3.5

### Patch Changes

- [#509](https://github.com/softistx/core/pull/509) [`cfcd502`](https://github.com/softistx/core/commit/cfcd5021c53fd2db33c2627c9762e0a47afeeb5a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The declarations now resolve under `moduleResolution: "nodenext"`: their
  relative imports end in `.js`. Nothing in the API changes.
- Updated dependencies [[`cfcd502`](https://github.com/softistx/core/commit/cfcd5021c53fd2db33c2627c9762e0a47afeeb5a)]:
  - @softistx/i18n@3.3.2
  - @softistx/shared@1.2.7
  - @softistx/shared-exceptions@1.3.5
  - @softistx/shared-logging@2.1.5
  - @softistx/shared-mongo@1.4.1

## 1.3.4

### Patch Changes

- [#497](https://github.com/softistx/core/pull/497) [`a657644`](https://github.com/softistx/core/commit/a6576442f6567c95ab635f8e42ea1b760ecb61f9) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump runtime dependencies to their latest patch and minor versions (jose, bullmq, bunqueue, ioredis, graphql-ws, ws, bson, mongoose, intl-messageformat, snakecase-keys, @modelcontextprotocol/server, @apollo/subgraph).
- Updated dependencies [[`a657644`](https://github.com/softistx/core/commit/a6576442f6567c95ab635f8e42ea1b760ecb61f9)]:
  - @softistx/i18n@3.2.4
  - @softistx/shared@1.2.4
  - @softistx/shared-mongo@1.3.4

## 1.3.3

### Patch Changes

- [`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publish the package publicly on npmjs: `publishConfig.access` is now `public` and the repository is open source.
- Updated dependencies [[`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c)]:
  - @softistx/i18n@3.2.3
  - @softistx/shared-exceptions@1.3.2
  - @softistx/shared-logging@2.1.3
  - @softistx/shared-mongo@1.3.3
  - @softistx/shared@1.2.3

## 1.3.2

### Patch Changes

- [#483](https://github.com/softistx/core/pull/483) [`7ea803b`](https://github.com/softistx/core/commit/7ea803bdfdfdaeb9aa899ab8e1b633ac164e2d2e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump runtime dependencies to their latest patch and minor versions (mongoose 9.13, bullmq 6.7, zod 4.6, hono 4.13.22, intl-messageformat 12.2, and others).
- Updated dependencies [[`7ea803b`](https://github.com/softistx/core/commit/7ea803bdfdfdaeb9aa899ab8e1b633ac164e2d2e)]:
  - @softistx/shared-logging@2.1.2
  - @softistx/shared@1.2.2
  - @softistx/shared-mongo@1.3.2
  - @softistx/i18n@3.2.2

## 1.3.1

### Patch Changes

- [#435](https://github.com/softistx/nxgt-core/pull/435) [`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publishes publicly to npmjs: `publishConfig` is now `{ registry: "https://registry.npmjs.org", access: "public" }`. An app that still maps `@softistx` to npm.softistx.com keeps installing unchanged, since that registry proxies npmjs.
- Updated dependencies [[`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82)]:
  - @softistx/i18n@3.2.1
  - @softistx/shared@1.2.1
  - @softistx/shared-exceptions@1.3.1
  - @softistx/shared-logging@2.1.1
  - @softistx/shared-mongo@1.3.1

## 1.3.0

### Minor Changes

- [#356](https://github.com/softistx/nxgt-core/pull/356) [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/shared-storage` (npm) to `@softistx/shared-storage` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared-storage` with `@softistx/shared-storage` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

  ```toml
  [install.scopes]
  "@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
  ```

  `@nxgt/shared-storage` gets no new version.

### Patch Changes

- Updated dependencies [[`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7)]:
  - @softistx/i18n@3.2.0
  - @softistx/shared-exceptions@1.2.0
  - @softistx/shared-logging@2.1.0
  - @softistx/shared-mongo@1.3.0
  - @softistx/shared@1.2.0

## 1.2.3

### Patch Changes

- Updated dependencies [[`c9269f2`](https://github.com/softistx/nxgt-core/commit/c9269f29506896877a81d5b39d1f7b532efea3bb)]:
  - @nxgt/i18n@3.0.0
  - @nxgt/shared-exceptions@1.1.2
  - @nxgt/shared-mongo@1.2.3

## 1.2.2

### Patch Changes

- [#300](https://github.com/softistx/nxgt-core/pull/300) [`258aa51`](https://github.com/softistx/nxgt-core/commit/258aa512be768a2b72a95fa16c82b0e6a894fc3a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `resources` now translate GridFSService's `files.errors.file-not-found` and `files.errors.file-not-found-after-rename`, which used to show as raw keys, and the French resources say every `storage.errors.*` message in French; all but one were left in English.

- [#299](https://github.com/softistx/nxgt-core/pull/299) [`9cd10db`](https://github.com/softistx/nxgt-core/commit/9cd10db0967283c54b535c355070c72bcda65a71) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The tarball no longer ships `dist/test/has-s3.d.ts`, the declaration of a spec helper that nothing exports.

- [#297](https://github.com/softistx/nxgt-core/pull/297) [`4689cd5`](https://github.com/softistx/nxgt-core/commit/4689cd58d5a990e440bafaeb0a44d00997546df6) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package ships a `docs/` folder with a troubleshooting page: one entry per message a consumer can hit, headed by the exact text, with when it happens, why, and the fix. The README links it.
- Updated dependencies [[`e01de85`](https://github.com/softistx/nxgt-core/commit/e01de85ab88882d5ae843b91725f2662aae75a98), [`1a07baf`](https://github.com/softistx/nxgt-core/commit/1a07bafd3439c37b5f1ffda5e67d255aa466526b)]:
  - @nxgt/shared-mongo@1.2.2
  - @nxgt/shared@1.1.2

## 1.2.1

### Patch Changes

- [#287](https://github.com/softistx/nxgt-core/pull/287) [`daca93d`](https://github.com/softistx/nxgt-core/commit/daca93d139839b2604c95a72991d9e0f1d37b0bb) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `StorageService.fetch` reads a key with a space, a `%` or a non-ASCII character. It answered a non-ok 404 `Response` for such a key, which `ensureExists` had just found, because Bun's `s3://` fetch misses it. It now fetches a URL presigned for the request's method, so `Range` and `HEAD` work as before. A method that cannot be signed, or an `x-amz-*`, `Host` or `Authorization` header, which the URL does not sign and S3 would refuse, is a `fetch-failed`: write metadata with `write`. The error logged for a failed fetch no longer carries the presigned URL. `S3_CREDENTIALS` lives in its own module, which ends the import cycle between `minio.service` and `storage.service`; it is still exported from the same place.
- Updated dependencies [[`8a818b1`](https://github.com/softistx/nxgt-core/commit/8a818b173909936133db0ebe5f839b9b702fecfe)]:
  - @nxgt/shared-logging@2.0.1

## 1.2.0

### Minor Changes

- [#269](https://github.com/softistx/nxgt-core/pull/269) [`a46477b`](https://github.com/softistx/nxgt-core/commit/a46477b94c63d04d10c9f3998cafd0594ba6378b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `StorageService.presign()` is the correctly spelled name; `presing()` keeps working and is deprecated.

## 1.1.1

### Patch Changes

- [#266](https://github.com/softistx/nxgt-core/pull/266) [`d5c1502`](https://github.com/softistx/nxgt-core/commit/d5c150211949a61ed2dd57384e048a66acfff1bb) Thanks [@SteveGT96](https://github.com/SteveGT96)! - This package's own log lines now read `[app]` by default through `@nxgt/shared-logging` 2.0.0; set `LOG_TAG` to keep your previous label.
- Updated dependencies [[`949157c`](https://github.com/softistx/nxgt-core/commit/949157c3c69c3e4bde922fa5cc9cd86d6c91e68b), [`d35aa47`](https://github.com/softistx/nxgt-core/commit/d35aa47afaa4deef218dbfd22946d1b35d72e388), [`d5c1502`](https://github.com/softistx/nxgt-core/commit/d5c150211949a61ed2dd57384e048a66acfff1bb)]:
  - @nxgt/shared-exceptions@1.1.1
  - @nxgt/shared-mongo@1.2.1
  - @nxgt/shared@1.1.1
  - @nxgt/shared-logging@2.0.0

## 1.1.0

### Minor Changes

- [#245](https://github.com/softistx/nxgt-core/pull/245) [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Accepts TypeScript 7 as well as 6: the `typescript` peer is now `^6.0.3 || ^7.0.0`, the same range in every `@nxgt/*` package, so the set installs with either and no peer conflict. The package does not use TypeScript at runtime; its built JavaScript and declarations are checked under both. Nothing changes under TypeScript 6.

### Patch Changes

- Updated dependencies [[`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc), [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc), [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc), [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc), [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc)]:
  - @nxgt/i18n@2.1.0
  - @nxgt/shared-exceptions@1.1.0
  - @nxgt/shared-logging@1.1.0
  - @nxgt/shared-mongo@1.2.0
  - @nxgt/shared@1.1.0

## 1.0.9

### Patch Changes

- [#235](https://github.com/softistx/nxgt-core/pull/235) [`542c4b2`](https://github.com/softistx/nxgt-core/commit/542c4b278d7c812aad05870053d798818dbec98f) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `StorageService` now throws the exceptions it documents. Each method awaits the SDK call inside its `try`, so a failed S3 call surfaces as a `CustomException` 500 carrying the method's message key instead of the raw SDK error. A missing key stays the 404 `storage.errors.file-not-found` rather than being rewrapped as a 500, and its message is the key with `{ key }` as options, so the handler that renders it no longer translates it twice. `fetch` now requests the object it names: the bucket goes in the S3 options, not in the `s3://` URL, which made every file a 404 when `S3_BUCKET` was set.
- Updated dependencies [[`5e3fb97`](https://github.com/softistx/nxgt-core/commit/5e3fb97b41a79e9d64d5e4331d67c24790aa2659)]:
  - @nxgt/shared-logging@1.0.5

## 1.0.8

### Patch Changes

- [#183](https://github.com/softistx/nxgt-core/pull/183) [`46d6137`](https://github.com/softistx/nxgt-core/commit/46d61372f3551c97bc6dd9be93b011a792cd4845) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Class fields are now emitted with define semantics (`MinioService`, `StorageService`, `GridFSService`), and `StorageService` passes `ensureExists` `{}` instead of `{ bucket: undefined }`.
- Updated dependencies [[`750a1f7`](https://github.com/softistx/nxgt-core/commit/750a1f7a447d5c558b16ab021a612ad6ce3aedd7)]:
  - @nxgt/shared@1.0.6
  - @nxgt/shared-exceptions@1.0.6
  - @nxgt/shared-mongo@1.1.6

## 1.0.7

### Patch Changes

- Updated dependencies [[`e307f99`](https://github.com/softistx/nxgt-core/commit/e307f99c98775754516d113ff918d0c3963c151c)]:
  - @nxgt/i18n@2.0.0
  - @nxgt/shared-exceptions@1.0.5
  - @nxgt/shared-mongo@1.1.5

## 1.0.6

### Patch Changes

- [#85](https://github.com/softistx/nxgt-core/pull/85) [`4704393`](https://github.com/softistx/nxgt-core/commit/4704393e3e980e05002d1da52c84055e53fa5c38) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Licensed MIT: the package ships a LICENSE file. It was `UNLICENSED` before, which gave no one the right to use it.
- Updated dependencies [[`4704393`](https://github.com/softistx/nxgt-core/commit/4704393e3e980e05002d1da52c84055e53fa5c38)]:
  - @nxgt/i18n@1.0.4
  - @nxgt/shared@1.0.4
  - @nxgt/shared-exceptions@1.0.4
  - @nxgt/shared-logging@1.0.4
  - @nxgt/shared-mongo@1.1.4

## 1.0.5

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
- Updated dependencies [[`1154ac6`](https://github.com/softistx/nxgt-core/commit/1154ac642f4a0dd843f78f7637150b0fa7ec87dc), [`4551db1`](https://github.com/softistx/nxgt-core/commit/4551db1fcde486ff3c4d8fc47763d2affd09625a), [`49bb8a3`](https://github.com/softistx/nxgt-core/commit/49bb8a34c1b5002f1f5379c722379c597efe0b83)]:
  - @nxgt/i18n@1.0.3
  - @nxgt/shared-logging@1.0.3
  - @nxgt/shared-exceptions@1.0.3
  - @nxgt/shared@1.0.3
  - @nxgt/shared-mongo@1.1.3

## 1.0.4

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
  - @nxgt/i18n@1.0.2
  - @nxgt/shared@1.0.2
  - @nxgt/shared-exceptions@1.0.2
  - @nxgt/shared-logging@1.0.2
  - @nxgt/shared-mongo@1.1.2

## 1.0.3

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
  - @nxgt/i18n@1.0.1
  - @nxgt/shared@1.0.1
  - @nxgt/shared-exceptions@1.0.1
  - @nxgt/shared-logging@1.0.1
  - @nxgt/shared-mongo@1.1.1

## 1.0.2

### Patch Changes

- Updated dependencies [[`d7e75d4`](https://github.com/softistx/nxgt-core/commit/d7e75d47e01aedb9106c946c730b0ef6c36a691d)]:
  - @nxgt/shared-mongo@1.1.0

## 1.0.1

### Patch Changes

- Updated dependencies [[`95c0ec0`](https://github.com/softistx/nxgt-core/commit/95c0ec06dd1f3d3d0f527bc0e8689f40a99195d1)]:
  - @nxgt/shared-mongo@1.0.1

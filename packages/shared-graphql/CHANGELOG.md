# @nxgt/shared-graphql

## 3.5.6

### Patch Changes

- [#509](https://github.com/softistx/core/pull/509) [`cfcd502`](https://github.com/softistx/core/commit/cfcd5021c53fd2db33c2627c9762e0a47afeeb5a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The declarations now resolve under `moduleResolution: "nodenext"`: their
  relative imports end in `.js`. Nothing in the API changes.
- Updated dependencies [[`cfcd502`](https://github.com/softistx/core/commit/cfcd5021c53fd2db33c2627c9762e0a47afeeb5a)]:
  - @softistx/i18n@3.3.2
  - @softistx/security@5.0.7
  - @softistx/shared@1.2.7
  - @softistx/shared-exceptions@1.3.5
  - @softistx/shared-logging@2.1.5
  - @softistx/shared-mongo@1.4.1

## 3.5.5

### Patch Changes

- [#501](https://github.com/softistx/core/pull/501) [`8b761ca`](https://github.com/softistx/core/commit/8b761ca49b0e4ed07b231c3aa813044fabb66190) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Raise dependency ranges: `bullmq` 6.9.1, `bunqueue` 2.10.2, `snakecase-keys` 9.1.0, `@apollo/subgraph` 2.17.2, `@hono/zod-validator` 0.9.2 and `hono-rate-limiter` 0.5.5.
- Updated dependencies [[`8b761ca`](https://github.com/softistx/core/commit/8b761ca49b0e4ed07b231c3aa813044fabb66190), [`683d71f`](https://github.com/softistx/core/commit/683d71fe3019e6da72632fd2025a214e6bf63320), [`683d71f`](https://github.com/softistx/core/commit/683d71fe3019e6da72632fd2025a214e6bf63320), [`683d71f`](https://github.com/softistx/core/commit/683d71fe3019e6da72632fd2025a214e6bf63320)]:
  - @softistx/shared@1.2.5
  - @softistx/shared-exceptions@1.3.3
  - @softistx/i18n@3.3.0
  - @softistx/security@5.0.6

## 3.5.4

### Patch Changes

- [#497](https://github.com/softistx/core/pull/497) [`a657644`](https://github.com/softistx/core/commit/a6576442f6567c95ab635f8e42ea1b760ecb61f9) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump runtime dependencies to their latest patch and minor versions (jose, bullmq, bunqueue, ioredis, graphql-ws, ws, bson, mongoose, intl-messageformat, snakecase-keys, @modelcontextprotocol/server, @apollo/subgraph).
- Updated dependencies [[`a657644`](https://github.com/softistx/core/commit/a6576442f6567c95ab635f8e42ea1b760ecb61f9)]:
  - @softistx/i18n@3.2.4
  - @softistx/security@5.0.5
  - @softistx/shared@1.2.4
  - @softistx/shared-mongo@1.3.4

## 3.5.3

### Patch Changes

- [`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publish the package publicly on npmjs: `publishConfig.access` is now `public` and the repository is open source.
- Updated dependencies [[`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c)]:
  - @softistx/i18n@3.2.3
  - @softistx/security@5.0.4
  - @softistx/shared-exceptions@1.3.2
  - @softistx/shared-logging@2.1.3
  - @softistx/shared-mongo@1.3.3
  - @softistx/shared@1.2.3

## 3.5.2

### Patch Changes

- [#483](https://github.com/softistx/core/pull/483) [`7ea803b`](https://github.com/softistx/core/commit/7ea803bdfdfdaeb9aa899ab8e1b633ac164e2d2e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump runtime dependencies to their latest patch and minor versions (mongoose 9.13, bullmq 6.7, zod 4.6, hono 4.13.22, intl-messageformat 12.2, and others).
- Updated dependencies [[`7ea803b`](https://github.com/softistx/core/commit/7ea803bdfdfdaeb9aa899ab8e1b633ac164e2d2e), [`7ea803b`](https://github.com/softistx/core/commit/7ea803bdfdfdaeb9aa899ab8e1b633ac164e2d2e)]:
  - @softistx/security@5.0.3
  - @softistx/shared-logging@2.1.2
  - @softistx/shared@1.2.2
  - @softistx/shared-mongo@1.3.2
  - @softistx/i18n@3.2.2

## 3.5.1

### Patch Changes

- [#435](https://github.com/softistx/nxgt-core/pull/435) [`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publishes publicly to npmjs: `publishConfig` is now `{ registry: "https://registry.npmjs.org", access: "public" }`. An app that still maps `@softistx` to npm.softistx.com keeps installing unchanged, since that registry proxies npmjs.
- Updated dependencies [[`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82), [`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82)]:
  - @softistx/i18n@3.2.1
  - @softistx/shared@1.2.1
  - @softistx/shared-exceptions@1.3.1
  - @softistx/shared-logging@2.1.1
  - @softistx/shared-mongo@1.3.1
  - @softistx/security@5.0.2

## 3.5.0

### Minor Changes

- [#386](https://github.com/softistx/nxgt-core/pull/386) [`3ab148e`](https://github.com/softistx/nxgt-core/commit/3ab148e79a37769c72b8c9e8b1a1e07fff03afe0) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `createMaskError` and `createFormatError` recognise the 5.0 `PolicyRefusal` of `@softistx/security` by its registered brand symbol (no import of `@softistx/security`), translate its `messageKey` and answer `extensions.code` = its `errorCode` and `http.status` = its status. `createFormatError` sets `http.status` for a refusal, which its `CustomException` branch does not, so a 401 or 503 reaches the client's HTTP status. It takes effect with `@softistx/security` 5.0 and relies on the new `@softistx/shared-exceptions` minor. It now depends on `@softistx/security` `^5`: bump `@softistx/security` to 5 in the same change, so the app installs one copy of it and its policy types match those this package uses (see the [migration guide](https://github.com/softistx/nxgt-core/blob/develop/packages/security/docs/guide/migrating-to-5.md)).

### Patch Changes

- Updated dependencies [[`3ab148e`](https://github.com/softistx/nxgt-core/commit/3ab148e79a37769c72b8c9e8b1a1e07fff03afe0), [`050b3b1`](https://github.com/softistx/nxgt-core/commit/050b3b149d9dc0e1549dfeb10ff02f50bfa09f9e), [`c2b3983`](https://github.com/softistx/nxgt-core/commit/c2b39837162e51935731a7e0d7e3a39a33c1d753), [`7cce51d`](https://github.com/softistx/nxgt-core/commit/7cce51d50fb09388e4758b84761cc356fb481e16), [`639946b`](https://github.com/softistx/nxgt-core/commit/639946bfb8ce289efa0f85bfe886b4607e6c90cb)]:
  - @softistx/shared-exceptions@1.3.0
  - @softistx/security@5.0.0

## 3.4.0

### Minor Changes

- [#356](https://github.com/softistx/nxgt-core/pull/356) [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/shared-graphql` (npm) to `@softistx/shared-graphql` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared-graphql` with `@softistx/shared-graphql` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

  ```toml
  [install.scopes]
  "@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
  ```

  `@nxgt/shared-graphql` gets no new version.

### Patch Changes

- Updated dependencies [[`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7)]:
  - @softistx/i18n@3.2.0
  - @softistx/security@4.4.0
  - @softistx/shared-exceptions@1.2.0
  - @softistx/shared-logging@2.1.0
  - @softistx/shared-mongo@1.3.0
  - @softistx/shared@1.2.0

## 3.3.3

### Patch Changes

- Updated dependencies [[`c9269f2`](https://github.com/softistx/nxgt-core/commit/c9269f29506896877a81d5b39d1f7b532efea3bb)]:
  - @nxgt/i18n@3.0.0
  - @nxgt/shared-exceptions@1.1.2
  - @nxgt/shared-mongo@1.2.3

## 3.3.2

### Patch Changes

- [#282](https://github.com/softistx/nxgt-core/pull/282) [`48ffe46`](https://github.com/softistx/nxgt-core/commit/48ffe466b7677f8b641c61934f13b7754a6f6994) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `createMaskError` keeps the `path` and `locations` of a `CustomException`, a Mongoose error and an Ory outage. They reached the client without them, so it could not tell which field failed; a denial and an unexpected error already kept them.

## 3.3.1

### Patch Changes

- [#266](https://github.com/softistx/nxgt-core/pull/266) [`949157c`](https://github.com/softistx/nxgt-core/commit/949157c3c69c3e4bde922fa5cc9cd86d6c91e68b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The README, the published type declarations and the source comments name the consumer repositories and applications generically. No code change in this entry.

- [#266](https://github.com/softistx/nxgt-core/pull/266) [`d5c1502`](https://github.com/softistx/nxgt-core/commit/d5c150211949a61ed2dd57384e048a66acfff1bb) Thanks [@SteveGT96](https://github.com/SteveGT96)! - This package's own log lines now read `[app]` by default through `@nxgt/shared-logging` 2.0.0; set `LOG_TAG` to keep your previous label.
- Updated dependencies [[`949157c`](https://github.com/softistx/nxgt-core/commit/949157c3c69c3e4bde922fa5cc9cd86d6c91e68b), [`d35aa47`](https://github.com/softistx/nxgt-core/commit/d35aa47afaa4deef218dbfd22946d1b35d72e388), [`d5c1502`](https://github.com/softistx/nxgt-core/commit/d5c150211949a61ed2dd57384e048a66acfff1bb)]:
  - @nxgt/shared-exceptions@1.1.1
  - @nxgt/shared-mongo@1.2.1
  - @nxgt/shared@1.1.1
  - @nxgt/security@4.3.1
  - @nxgt/shared-logging@2.0.0

## 3.3.0

### Minor Changes

- [#245](https://github.com/softistx/nxgt-core/pull/245) [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Accepts TypeScript 7 as well as 6: the `typescript` peer is now `^6.0.3 || ^7.0.0`, the same range in every `@nxgt/*` package, so the set installs with either and no peer conflict. The package does not use TypeScript at runtime; its built JavaScript and declarations are checked under both. Nothing changes under TypeScript 6.

### Patch Changes

- Updated dependencies [[`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc), [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc), [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc), [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc), [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc), [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc)]:
  - @nxgt/i18n@2.1.0
  - @nxgt/security@4.3.0
  - @nxgt/shared-exceptions@1.1.0
  - @nxgt/shared-logging@1.1.0
  - @nxgt/shared-mongo@1.2.0
  - @nxgt/shared@1.1.0

## 3.2.0

### Minor Changes

- [#237](https://github.com/softistx/nxgt-core/pull/237) [`4381f5c`](https://github.com/softistx/nxgt-core/commit/4381f5c82512ebf6de83dd4e9857916cd21fd01c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `createYogaHono` takes `sandbox?: boolean`: the Apollo Sandbox page is served by default only when `NODE_ENV` is explicitly `development` or `test` (read when `createYogaHono` is called); with `NODE_ENV` unset, `production` or anything else its route answers 404. A dev setup with `NODE_ENV` unset must set `NODE_ENV=development` or pass `sandbox: true`. `sandbox: true` serves it in every environment and `sandbox: false` in none. Page options (`{ endpoint, port, … }`) still configure it, and their new `enabled` decides whether it is served, with the same default. `HonoYogaOptions` and `YogaHonoSandboxOptions` are exported. Yoga's own GraphiQL at `/graphql` is not controlled by `createYogaHono`: pass `createYoga({ graphiql: false })` to turn it off.

### Patch Changes

- [#237](https://github.com/softistx/nxgt-core/pull/237) [`38699bd`](https://github.com/softistx/nxgt-core/commit/38699bdd0c78f2a07f4877c6e1cd26b668c35f6f) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `createFormatError(translate, true)` hides internal detail from the client in production: an unexpected error — a plain `Error` a resolver threw, or anything thrown that is not an `Error` — answers `Unexpected error.` with `INTERNAL_SERVER_ERROR`, keeping its `path` and `locations`, as `createMaskError` masks it under Yoga; and no error carries `extensions.debugMessage` or `extensions.stacktrace`. Outside production, what a client receives is unchanged. Security note: an Apollo server that passes `production` should be upgraded, so that no error message meant for the server reaches its clients.

  `createFormatError` is now typed as returning the function itself, never `undefined`, so `new ApolloServer({ formatError: createFormatError(...) })` compiles under `exactOptionalPropertyTypes`.

- [#237](https://github.com/softistx/nxgt-core/pull/237) [`621331f`](https://github.com/softistx/nxgt-core/commit/621331fc7ff9fde2ab0fafb7b3bb8c1b9b008241) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `createMaskError` no longer sends a `CustomException`'s `debugMessage` to the client unless Yoga's `isDev` is on: in production (`isDev` false) the answer carries the code, the status and the translated message only, as `createFormatError` does. An outage's `debugMessage` follows the same rule, and `useOryAuth` throws it during context building as a finished `GraphQLError` with no `originalError`, which any `maskError` passes through unchanged, so it decides where it is thrown and adds it only when `NODE_ENV` is `development`. `serviceUnavailableError(error, debug = false)`, which is public, used to always add `debugMessage`; it now does so only when `debug` is true. Yoga does not derive `isDev` from `NODE_ENV` for a custom `maskError`: pass `maskedErrors: { maskError, isDev: process.env.NODE_ENV === 'development' }` to get `debugMessage` in development.
- Updated dependencies [[`5e3fb97`](https://github.com/softistx/nxgt-core/commit/5e3fb97b41a79e9d64d5e4331d67c24790aa2659)]:
  - @nxgt/shared-logging@1.0.5

## 3.1.2

### Patch Changes

- [#199](https://github.com/softistx/nxgt-core/pull/199) [`224be68`](https://github.com/softistx/nxgt-core/commit/224be68d8e70e071a1d2e68c95ed4203e8c1b26d) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship `@types/graphql-upload` as a dependency. The built `dist/upload.d.ts` imports `graphql-upload/graphqlUploadExpress.mjs`, and `graphql-upload` 18 ships no types of its own, so the types were only a devDependency: a consumer with `skipLibCheck: false` got TS7016 and with `skipLibCheck: true` got the upload middleware as `any`.
- Updated dependencies [[`d1fb6a1`](https://github.com/softistx/nxgt-core/commit/d1fb6a1f0c41b2edda591ffaa33b1a90580a67b9), [`37f4863`](https://github.com/softistx/nxgt-core/commit/37f4863da7587f66d4e4d2634d6a3e84e3497f4c)]:
  - @nxgt/shared-mongo@1.1.10

## 3.1.1

### Patch Changes

- [#183](https://github.com/softistx/nxgt-core/pull/183) [`46d6137`](https://github.com/softistx/nxgt-core/commit/46d61372f3551c97bc6dd9be93b011a792cd4845) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `useOryAuth()` and `useAuth()` still write `user`, `claims` and `token` as explicit keys, `undefined` included, so a request with no credential clears a `user`, `claims` or `token` the app's context factory set (Envelop merges `extendContext` with `Object.assign`, and Yoga runs the context factory before plugins). To allow that under `exactOptionalPropertyTypes`, `GraphQLBaseContext`, `PrincipalContext`, `OryContext#claims` and `resolveOryPrincipal`'s result now type `user`, `claims` and `token` as `T | undefined`. Without `exactOptionalPropertyTypes` this changes nothing. With it, code that assigns one of these types to a shape whose `user`, `claims` or `token` is `?: T` must add `| undefined` there; a plugin calling `extendContext({ user: undefined })` now compiles.

  `toPrincipal` (exported) now omits `username`, `clientId`, `scope` and `exp` instead of setting them to `undefined`; `readPermissions`/`permissionArgs` (`message`), `scopeOf` (`namespaces`) and `guardField` (`subscribe`) omit keys the same way; and `mask-error` passes `nodes ?? null`.
- Updated dependencies [[`750a1f7`](https://github.com/softistx/nxgt-core/commit/750a1f7a447d5c558b16ab021a612ad6ce3aedd7)]:
  - @nxgt/security@4.2.1
  - @nxgt/shared@1.0.6
  - @nxgt/shared-exceptions@1.0.6
  - @nxgt/shared-mongo@1.1.6

## 3.1.0

### Minor Changes

- [#169](https://github.com/softistx/nxgt-core/pull/169) [`e307f99`](https://github.com/softistx/nxgt-core/commit/e307f99c98775754516d113ff918d0c3963c151c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@nxgt/i18n` no longer reads the Hono request context: `getLanguage()` asks the language sources registered with `registerLanguageSource()`, then `localStorage`, then the fallback, and the package no longer depends on `hono`. `@nxgt/shared-hono` registers the Hono source (`honoLanguageSource`, `useHonoLanguage()`) when imported and declares `c.get('language')`; `@nxgt/shared-graphql`'s `createYogaHono()` registers it too. An app on `@nxgt/shared-hono` sees no difference; one that used `@nxgt/i18n` beside Hono without it calls `useHonoLanguage()`.

- [#171](https://github.com/softistx/nxgt-core/pull/171) [`6e47ab1`](https://github.com/softistx/nxgt-core/commit/6e47ab1b39db72e219374fdbcde4794c0f6bd37d) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `sandboxExplorer` starts Apollo Sandbox at the GraphQL endpoint of the server that served the page — the request's own origin — when neither `port`, `hostname` nor `protocol` pins it, instead of `http://localhost:8080/graphql`. A new `initialEndpoint` option sets the whole URL. `createYogaHono` points it at `yoga.graphqlEndpoint`, and a leading slash in `graphqlEndpoint` no longer doubles.

### Patch Changes

- Updated dependencies [[`e307f99`](https://github.com/softistx/nxgt-core/commit/e307f99c98775754516d113ff918d0c3963c151c)]:
  - @nxgt/i18n@2.0.0
  - @nxgt/shared-exceptions@1.0.5
  - @nxgt/shared-mongo@1.1.5

## 3.0.1

### Patch Changes

- [#164](https://github.com/softistx/nxgt-core/pull/164) [`91261fd`](https://github.com/softistx/nxgt-core/commit/91261fd32566bfbdab1894bb2508a15777a9cede) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@nxgt/security/gateway`: `gatewaySecret`, `requireGatewayTrust`, `assertGatewaySecret`, `GATEWAY_SECRET_HEADER` and the `GatewayTrust` types — the one definition of "which gateway may name the caller". `@nxgt/shared-graphql` and `@nxgt/shared-hono` both re-export `gatewaySecret`, `GATEWAY_SECRET_HEADER` and the types, and each wraps `requireGatewayTrust` in a `requireGatewayTrust(options, caller)` of its own, so a gateway's secret means the same thing to a REST and a GraphQL service. The subpath imports nothing.

  `@nxgt/shared-graphql` now re-exports it rather than carrying its own copy. Its exports, their behaviour and their error messages are unchanged.
- Updated dependencies [[`91261fd`](https://github.com/softistx/nxgt-core/commit/91261fd32566bfbdab1894bb2508a15777a9cede)]:
  - @nxgt/security@4.2.0

## 3.0.0

### Major Changes

- [#162](https://github.com/softistx/nxgt-core/pull/162) [`a0bc3e3`](https://github.com/softistx/nxgt-core/commit/a0bc3e3fc38544037f98438e3c06012a1d3e908b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - 3.0: the caller comes only from a verified source, `@check` is gone, and every denial is a `GraphQLError` with its status. Every break has a before and after in [Migrating to 3.0](https://github.com/softistx/nxgt-core/blob/develop/packages/shared-graphql/docs/guide/migrating-to-3.md).
  - **Security — `useAuth()` and `extractJwtPlugin` no longer trust the request body.** They copied the caller from the GraphQL request's `extensions`, which any client writes, so a client reaching a service directly could name itself anyone. Both now take `{ trustedGateway }` and read `extensions` only for a request it vouches for; `gatewaySecret({ secret, header? })` is the stock proof (a header compared in constant time, `x-gateway-secret` by default, a secret of at least 16 characters). **Without a `trustedGateway`, both throw a `TypeError` when called.** **`extractJwtPlugin` is now a function**: `plugins: [extractJwtPlugin({ trustedGateway })]`. **It no longer logs the payload.** **A `user` / `payload` without a non-empty string `sub` is ignored.** **Over WebSocket, `useAuth()` reads no caller** — resolve it per connection with `resolveWsUser`. An API that resolves its own callers uses `useOryAuth(ory)`.
  - **`@check` is removed**, with `CHECK_DIRECTIVE_SDL`, `graphql/directives/check.graphqls`, `readChecks`, `readRequirements`, `CheckArgs` and `CheckDenial` (now `FieldPermission` and `PermissionDenial`). **`KETO_DIRECTIVES_SDL` is `@permission` alone.** **A field still carrying a `@check` of 2.x's shape is refused at build**, naming the field. **The mistakes 2.x only warned about on a `@check`** — an argument the field does not declare, a guard on an interface field — **are `TypeError`s**, as they are for `@permission`.
  - **`@authenticated` takes `type: [String!]`** and is enforced by the new `useAuthenticated()` / `applyAuthenticated()`: no caller is `UNAUTHENTICATED` (401), a caller of a type `type:` does not name is `FORBIDDEN` (403); the field's, its type's and its interfaces' directives are AND-ed, a guarded scalar or enum guards every field returning it, and a subscription is refused before its stream opens; `type: []`, an unknown type and disjoint restrictions are refused at build. **`SHARED_TYPE_DEFS` declares `@authenticated(type: [String!])`.** Federation's own argument-less `@authenticated`, which a subgraph imports, is read as "any caller", so `FEDERATION_DIRECTIVES` keeps federation's shape. New: `AUTHENTICATED_DIRECTIVE_SDL`, `CALLER_TYPES`.
  - **Denials are `GraphQLError`s**: `@permission`, `@authenticated`, `requireUser` and `can` throw `denial(code, message?)`, carrying `extensions { code, http { status } }`, so a server without `createMaskError` answers 401/403/404 rather than a masked 500. **Code that caught them as `CustomException` must test `GraphQLError` and `extensions.code`.** `createMaskError` and `createFormatError` translate a denial's i18n key with your `translate`, as before. New: `denial`, `denialMessageKey`.
  - **Dependencies dropped**, since nothing here imported them: **`@graphql-hive/gateway`, `@envelop/generic-auth`, `@envelop/extended-validation`, `@hono/zod-validator`, `zod`**. An app that imported one without declaring it must declare it.
  - **`@nxgt/ory-sdk` peered `>=0.1.0 <1`**; every published version is still inside it.
  - **`graphql` peered `^16.9.0 || ^17.0.0`** (was `^16.4.2 || ^17.0.0`).
  - **`sandboxExpolorer` renamed `sandboxExplorer`**, with no alias.

  `applyKetoChecks` and `applyAuthenticated` mark the fields they guard and leave a marked field alone, so `useKetoChecks` and `useAuthenticated` settle beside each other in either order, `@authenticated` is checked before `@permission` on a field carrying both, and a merged schema's unguarded half is guarded when transformed again. A field whose resolver was replaced since is guarded again. On a subscription, `@permission` reading `args.*` is now asked before `subscribe`, so a refused subscription opens no stream; one reading `parent.*` is asked of each event, as before.

### Patch Changes

- Updated dependencies [[`a0bc3e3`](https://github.com/softistx/nxgt-core/commit/a0bc3e3fc38544037f98438e3c06012a1d3e908b)]:
  - @nxgt/security@4.1.0

## 2.1.0

### Minor Changes

- [#160](https://github.com/softistx/nxgt-core/pull/160) [`2957545`](https://github.com/softistx/nxgt-core/commit/29575452770a024a0ee9217c33fd1c7c5668424f) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@permission(name, type, id, onDeny, message)` — one Keto question per directive, repeated for AND — answered by `useKetoChecks` alongside `@check`, in declaration order across both; `@check` is deprecated in its favour and keeps working. `id` accepts `parent.<path>` as well as `args.<path>` and `source.<path>`.

  More is refused when the schema is built, as a `TypeError` naming `Type.field`: an `args.<name>` the field does not declare, a namespace outside `useKetoChecks(ory, { namespaces })` when given, and a guard on an interface field, which no resolver runs through. On a `@check` the undeclared argument and the interface field are logged as warnings instead, so every schema that booted on 2.0 still boots. `@permission` is read only when its declaration has `name` and `type`, so a schema's own `@permission` of another shape is left alone; `@permission` and `PermissionDenial` are now names this package's `graphql/` ships.

  New: `requireUser(ctx)`, `can(ctx, { name, type, id })` (through the per-request memo; an outage throws, never answers `false`), the `OryGraphQLContext` type, `isOryUnavailable`, and the directive SDL as strings — `PERMISSION_DIRECTIVE_SDL`, `CHECK_DIRECTIVE_SDL`, `KETO_DIRECTIVES_SDL`.

  `graphql` moves from `dependencies` to a peer, `^16.4.2 || ^17.0.0`, and the suite runs on both majors: on graphql 17 a `@check` term without an explicit `id` used to refuse the schema.

  Fixes: `createFormatError` answers an Ory outage `SERVICE_UNAVAILABLE` rather than an internal error; both it and `createMaskError` recognise an `OryUnavailable` from a second copy of `@nxgt/ory-sdk`; and `createMaskError` masks a plain `Error` a resolver threw, as Yoga's default does, instead of passing its message to the client — a client that displayed those messages now sees `Unexpected error.`; throw a `CustomException` or a `GraphQLError` for a message meant for the caller.

## 2.0.1

### Patch Changes

- [#92](https://github.com/softistx/nxgt-core/pull/92) [`70ca700`](https://github.com/softistx/nxgt-core/commit/70ca700bec2ce5553a7574b891a5c2fe6ce6f62b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ask for `@nxgt/security@^4.0.0`, the major these packages are actually built
  against.

  `workspace:^` is substituted at pack time from `bun.lock`, not from the
  sibling's `package.json`. `changeset version` rewrites the manifests and leaves
  the lockfile alone, so 2.0.0 and 3.0.0 went to the registry asking for
  `@nxgt/security@^3.2.1` while their `dist` imported the 4.0.0 API. A consumer
  installed both majors: the 3.2.1 copy still reaches `stx-sdk/ory`, so
  `OryUnavailable` crossed a class boundary and a Kratos or Keto outage answered
  500 instead of 503.

  `changeset:version` now runs `bun install`, and `verify:artifacts` fails a
  tarball whose sibling range excludes the sibling being published beside it.

## 2.0.0

### Major Changes

- [#91](https://github.com/softistx/nxgt-core/pull/91) [`1494df8`](https://github.com/softistx/nxgt-core/commit/1494df8da29b8bc156f113cda7c5eae594cbd256) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Take the Ory layer from `@nxgt/ory-sdk` instead of `stx-sdk`.

  The code that `evaluateRequirement`, `createOry`, `OryPrincipal` and
  `OryUnavailable` come from has moved to the repository that owns the Ory stack
  and publishes as [`@nxgt/ory-sdk`](https://www.npmjs.com/package/@nxgt/ory-sdk).
  Nothing about the behaviour changes — same functions, same wire format, same
  `OryUnavailable`-is-a-503 rule.

  **This is breaking because the peer changed name.** Update your own manifest:

  ```diff
  -"stx-sdk": ">=1.1.0"
  +"@nxgt/ory-sdk": ">=0.1.0"
  ```

  `@nxgt/security` swaps it outright — it only ever used `stx-sdk/ory`.
  `@nxgt/shared-hono` and `@nxgt/shared-graphql` now declare **both**, because
  they still import `stx-sdk/auth` for the policy and MCP helpers. An app that
  uses neither Ory integration installs neither peer, as before.

  Also removed: the `oryAuth` tests for tokens minted by the edge. The edge was
  deleted from the platform in September 2026 and `createOry` no longer takes an
  `edge:` option, so those five tests covered a branch that does not exist.
  Nothing in `src/` referenced it.

### Patch Changes

- [#85](https://github.com/softistx/nxgt-core/pull/85) [`4704393`](https://github.com/softistx/nxgt-core/commit/4704393e3e980e05002d1da52c84055e53fa5c38) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Licensed MIT: the package ships a LICENSE file. It was `UNLICENSED` before, which gave no one the right to use it.
- Updated dependencies [[`4704393`](https://github.com/softistx/nxgt-core/commit/4704393e3e980e05002d1da52c84055e53fa5c38), [`1494df8`](https://github.com/softistx/nxgt-core/commit/1494df8da29b8bc156f113cda7c5eae594cbd256)]:
  - @nxgt/i18n@1.0.4
  - @nxgt/security@4.0.0
  - @nxgt/shared@1.0.4
  - @nxgt/shared-exceptions@1.0.4
  - @nxgt/shared-logging@1.0.4
  - @nxgt/shared-mongo@1.1.4

## 1.5.1

### Patch Changes

- [#57](https://github.com/softistx/nxgt-core/pull/57) [`1154ac6`](https://github.com/softistx/nxgt-core/commit/1154ac642f4a0dd843f78f7637150b0fa7ec87dc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship complete npm pages for every package.

  Each README now has the same shape — what it is, install, subpaths, usage,
  then the traps — and covers the public API a consumer actually imports,
  not just the one-line summary. `@nxgt/security` keeps the engine, keto,
  unmatched, GraphQL wrapper and integrations; it drops only the in-monorepo
  paths and the Oathkeeper paragraph that no longer name anything.
- Updated dependencies [[`1154ac6`](https://github.com/softistx/nxgt-core/commit/1154ac642f4a0dd843f78f7637150b0fa7ec87dc), [`4551db1`](https://github.com/softistx/nxgt-core/commit/4551db1fcde486ff3c4d8fc47763d2affd09625a), [`49bb8a3`](https://github.com/softistx/nxgt-core/commit/49bb8a34c1b5002f1f5379c722379c597efe0b83)]:
  - @nxgt/i18n@1.0.3
  - @nxgt/shared-logging@1.0.3
  - @nxgt/shared-exceptions@1.0.3
  - @nxgt/shared@1.0.3
  - @nxgt/shared-mongo@1.1.3
  - @nxgt/security@3.2.1

## 1.5.0

### Minor Changes

- [#44](https://github.com/softistx/nxgt-core/pull/44) [`2163604`](https://github.com/softistx/nxgt-core/commit/216360404ccea2373a109b3c8b7718119da64c72) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Claims speak Kratos, from one mapper instead of two

  `PolicyClaims` is now Kratos/OIDC-shaped. `kind`, `email`, `email_verified`,
  `aal` and `aud` are first-class and documented — an Ory caller has carried them
  all along, but they existed only through the index signature, so a rule could
  read them and nothing said they were there. The oauth-api vocabulary
  (`username`, `authorities`, `roles`, `permissions`, `uid`, `user`) stays and is
  still checked by `checkAuthorities`, marked `@deprecated`: `apps/oauth` is being
  retired in favour of Kratos/Hydra/Keto, and three rules documents in production
  still name those fields. `user` went from `any` to `unknown`; nothing in the
  parc reads it.

  The new `@nxgt/security/integrations/ory` entrypoint exports
  `claimsFromOryPrincipal`, and `oryAuth()` (Hono) and `useOryAuth()` (Yoga) both
  call it. They used to build the object themselves, and had drifted: the REST one
  wrote `exp` as an **ISO string** into a field declared `number`, so
  `claims.exp < Date.now() / 1000` compared a string to a number and was false for
  every value it could hold; the GraphQL one wrote seconds but dropped
  `email_verified`, `aal` and `aud` entirely, so `expression: "claims.aal ===
  'aal2'"` guarded a REST route and silently guarded nothing on a field. One
  mapper is what stops that, the same way one `evaluateRequirement` stops the three
  Keto vocabularies disagreeing.

  `useOryAuth()` now puts `claims` on the GraphQL context beside `user`. That is
  additive — `user` is unchanged, services read it — and it is what
  `applyGraphqlPolicy`'s `getClaims` should return: `TokenPrincipal` has nowhere to
  put `email_verified` or `aal`.

  `policyGuard` also stopped logging every Ory-native decision against
  "anonymous". It named the caller by `username` only, which an Ory caller does
  not have; it now falls back to `sub`, then `clientId`.

  Consumers: an Ory-native app that reads `claims.exp` gets a number where it got
  a string. No application that used it did. A GraphQL app can switch its `getClaims` from
  `context.user` to `context.claims` to gain the four claims it was missing.

### Patch Changes

- Updated dependencies [[`2163604`](https://github.com/softistx/nxgt-core/commit/216360404ccea2373a109b3c8b7718119da64c72)]:
  - @nxgt/security@3.2.0

## 1.4.2

### Patch Changes

- Updated dependencies [[`76cdb22`](https://github.com/softistx/nxgt-core/commit/76cdb22b07a1c843479672cd59180f0ee961d8af)]:
  - @nxgt/security@3.0.0

## 1.4.1

### Patch Changes

- Updated dependencies [[`3a9d46c`](https://github.com/softistx/nxgt-core/commit/3a9d46c6e9741b41381ad8e2d3dda3c57e87af34)]:
  - @nxgt/security@2.0.0

## 1.4.0

### Minor Changes

- [#27](https://github.com/softistx/nxgt-core/pull/27) [`cfd8215`](https://github.com/softistx/nxgt-core/commit/cfd8215a8a19f181cdc6aecc3fd5f64f5f58fab3) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Let a check word its refusal like the layer beneath it.

  `@check` and `ketoCheck` take a `message` — the i18n key a denial carries —
  falling back to the shared `errors.not-found` and
  `errors.insufficient-permissions` as before.

  This is not cosmetic. A field or route guarded by one of these is guarded
  **twice**: once declaratively, and again by the `require<M>Access` its service
  calls, because the service is reachable from places the schema is not. Both
  answer 404 for a caller who may not see the object. If they word that 404
  differently — "Could not find the requested resource." from the directive,
  "Note not found." from the service — the wording alone tells the caller which
  layer spoke, and therefore whether the object exists.

  That is the exact distinction `NOT_FOUND` is there to hide, and it appeared the
  first time a real API adopted the directive.

## 1.3.0

### Minor Changes

- [#25](https://github.com/softistx/nxgt-core/pull/25) [`8f8da52`](https://github.com/softistx/nxgt-core/commit/8f8da521309ed9d6787d7e51bd9f4b00f6dd115b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Let a schema and a route say which Keto permission they require.

  An Ory-native API knows two things about a caller and can express only one of
  them. `@authenticated` and a rules file's `authenticated: true` ask whether
  anyone is calling; nothing asks **may this caller `view` `Note:n1`** — a
  question about one object, which is the only kind Keto answers. So that
  question lived in prose: "Needs `edit`", "NOT_FOUND unless the caller holds
  `view`", written in a docstring or a comment, true until it was not.

  Two integrations of one grammar now say it where it is read:

  ```graphql
  note(id: ID!): Note!
  	@check(permissions: [[{ namespace: "Note", permit: "view" }]])
  ```

  ```ts
  app.get('/:id',
    ketoCheck([[{ namespace: 'Bookmark', permit: 'view', id: 'param.id' }]]),
    handler);
  ```

  `permissions` is disjunctive normal form — outer list OR, inner list AND — the
  same shape `@policy(policies: [["ADMIN"]])` already uses. Both are repeatable,
  and evaluated in declaration order with their own `onDeny`, which is how a
  denial stays a **404 for a stranger** (an id cannot be probed) and a **403 for
  a viewer** (who already knows the object exists). The evaluator itself is
  `@nxgt/ory-sdk`'s, so the two cannot drift.

  `@nxgt/shared-graphql` adds `useKetoChecks(ory)`, `applyKetoChecks(schema)` and
  the SDL in `graphql/directives/check.graphqls` — shipped, so any schema built
  from `SHARED_SCHEMA_PATH` already declares `@check`.

  `@nxgt/shared-hono` adds `ketoCheck()`, `useOry()` and `requireAuthenticated()`
  — the last being everything a rules file said about an Ory-native API, since
  `oryAuth()` lets an anonymous caller through on purpose.

  Both put a **per-request loader** on the context that batches distinct
  questions into one `POST /relation-tuples/batch/check` and memoises identical
  ones. So the access layer that already asks Keto keeps asking, and the second
  question costs nothing.

  Nothing changes for a consumer that does not use them. One that does needs
  `stx-sdk` **1.1.0**, where the grammar and `ory.checkMany` live: the peer range
  moved to `>=1.1.0`.

  Neither covers a field or route that answers a **list** the caller is entitled
  to. That is not a check but a Keto query folded into the database filter before
  the read, and filtering after would make `totalCount` and the cursors lie.

## 1.2.3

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
  - @nxgt/security@1.0.2
  - @nxgt/shared@1.0.2
  - @nxgt/shared-exceptions@1.0.2
  - @nxgt/shared-logging@1.0.2
  - @nxgt/shared-mongo@1.1.2

## 1.2.2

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
  - @nxgt/security@1.0.1
  - @nxgt/shared@1.0.1
  - @nxgt/shared-exceptions@1.0.1
  - @nxgt/shared-logging@1.0.1
  - @nxgt/shared-mongo@1.1.1

## 1.2.1

### Patch Changes

- Updated dependencies [[`d7e75d4`](https://github.com/softistx/nxgt-core/commit/d7e75d47e01aedb9106c946c730b0ef6c36a691d)]:
  - @nxgt/shared-mongo@1.1.0

## 1.2.0

### Minor Changes

- [#10](https://github.com/softistx/nxgt-core/pull/10) [`9d6777a`](https://github.com/softistx/nxgt-core/commit/9d6777a48edbfdf943b52c934c23ca4dc77f98b6) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship the shared `.graphqls` in the tarball.

  The package's SDL — the `Void` scalar, the filter inputs, the shared object
  types — lived under `src/`, which `files` excludes, so a consumer installing
  from the registry got the resolvers without the types they resolve. It now
  lives in `graphql/` at the package root and is published.

  `SHARED_SCHEMA_PATH` points at it. It used to be `join(__dirname, './**/*.graphqls')`,
  which resolved to `dist/` in a published package and to `src/utils/` in the
  workspace — neither holds any SDL. It now walks up to the package root, which
  is the one anchor both layouts share.

## 1.1.0

### Minor Changes

- [#8](https://github.com/softistx/nxgt-core/pull/8) [`8628ff5`](https://github.com/softistx/nxgt-core/commit/8628ff5c89ed4ea64a588b0744af02ec12800f22) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The GraphQL context carries a `TokenPrincipal`, not a `Principal`. This package
  is nxgt-federation's alone — the consumer monorepo has no GraphQL — and what its
  server puts in the context is a decoded JWT: `sub`, `uid`, `scope`. `Principal`
  is the gateway-header shape, and after the merge it is the one the plain name
  resolves to, so `GraphQLBaseContext`, `PrincipalContext`, the `extract-jwt`
  plugin and the websocket context all promised a caller shape their own code
  never produces. `ws-context.ts` gave it away: it reads `data.sub` and casts.

## 1.0.1

### Patch Changes

- Updated dependencies [[`95c0ec0`](https://github.com/softistx/nxgt-core/commit/95c0ec06dd1f3d3d0f527bc0e8689f40a99195d1)]:
  - @nxgt/shared-mongo@1.0.1

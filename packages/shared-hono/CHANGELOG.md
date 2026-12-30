# @nxgt/shared-hono

## 4.6.6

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

## 4.6.5

### Patch Changes

- [#501](https://github.com/softistx/core/pull/501) [`8b761ca`](https://github.com/softistx/core/commit/8b761ca49b0e4ed07b231c3aa813044fabb66190) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Raise dependency ranges: `bullmq` 6.9.1, `bunqueue` 2.10.2, `snakecase-keys` 9.1.0, `@apollo/subgraph` 2.17.2, `@hono/zod-validator` 0.9.2 and `hono-rate-limiter` 0.5.5.

- [#502](https://github.com/softistx/core/pull/502) [`683d71f`](https://github.com/softistx/core/commit/683d71fe3019e6da72632fd2025a214e6bf63320) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `openfetchServiceUser()` given a gateway secret sets `redirect: 'error'` on the request: `fetch` keeps custom headers across a redirect, even to another origin, so the secret could leave the service. A service that answers such a call with a 3xx now makes it fail; call the final address.
- Updated dependencies [[`8b761ca`](https://github.com/softistx/core/commit/8b761ca49b0e4ed07b231c3aa813044fabb66190), [`683d71f`](https://github.com/softistx/core/commit/683d71fe3019e6da72632fd2025a214e6bf63320), [`683d71f`](https://github.com/softistx/core/commit/683d71fe3019e6da72632fd2025a214e6bf63320), [`683d71f`](https://github.com/softistx/core/commit/683d71fe3019e6da72632fd2025a214e6bf63320)]:
  - @softistx/shared@1.2.5
  - @softistx/shared-exceptions@1.3.3
  - @softistx/i18n@3.3.0
  - @softistx/security@5.0.6

## 4.6.4

### Patch Changes

- [#497](https://github.com/softistx/core/pull/497) [`a657644`](https://github.com/softistx/core/commit/a6576442f6567c95ab635f8e42ea1b760ecb61f9) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump runtime dependencies to their latest patch and minor versions (jose, bullmq, bunqueue, ioredis, graphql-ws, ws, bson, mongoose, intl-messageformat, snakecase-keys, @modelcontextprotocol/server, @apollo/subgraph).
- Updated dependencies [[`a657644`](https://github.com/softistx/core/commit/a6576442f6567c95ab635f8e42ea1b760ecb61f9)]:
  - @softistx/i18n@3.2.4
  - @softistx/security@5.0.5
  - @softistx/shared@1.2.4
  - @softistx/shared-mongo@1.3.4

## 4.6.3

### Patch Changes

- [`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publish the package publicly on npmjs: `publishConfig.access` is now `public` and the repository is open source.
- Updated dependencies [[`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c)]:
  - @softistx/i18n@3.2.3
  - @softistx/security@5.0.4
  - @softistx/shared-exceptions@1.3.2
  - @softistx/shared-logging@2.1.3
  - @softistx/shared-mongo@1.3.3
  - @softistx/shared@1.2.3

## 4.6.2

### Patch Changes

- [#483](https://github.com/softistx/core/pull/483) [`7ea803b`](https://github.com/softistx/core/commit/7ea803bdfdfdaeb9aa899ab8e1b633ac164e2d2e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump runtime dependencies to their latest patch and minor versions (mongoose 9.13, bullmq 6.7, zod 4.6, hono 4.13.22, intl-messageformat 12.2, and others).
- Updated dependencies [[`7ea803b`](https://github.com/softistx/core/commit/7ea803bdfdfdaeb9aa899ab8e1b633ac164e2d2e), [`7ea803b`](https://github.com/softistx/core/commit/7ea803bdfdfdaeb9aa899ab8e1b633ac164e2d2e)]:
  - @softistx/security@5.0.3
  - @softistx/shared-logging@2.1.2
  - @softistx/shared@1.2.2
  - @softistx/shared-mongo@1.3.2
  - @softistx/i18n@3.2.2

## 4.6.1

### Patch Changes

- [#435](https://github.com/softistx/nxgt-core/pull/435) [`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publishes publicly to npmjs: `publishConfig` is now `{ registry: "https://registry.npmjs.org", access: "public" }`. An app that still maps `@softistx` to npm.softistx.com keeps installing unchanged, since that registry proxies npmjs.
- Updated dependencies [[`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82), [`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82)]:
  - @softistx/i18n@3.2.1
  - @softistx/shared@1.2.1
  - @softistx/shared-exceptions@1.3.1
  - @softistx/shared-logging@2.1.1
  - @softistx/shared-mongo@1.3.1
  - @softistx/security@5.0.2

## 4.6.0

### Minor Changes

- [#386](https://github.com/softistx/nxgt-core/pull/386) [`3ab148e`](https://github.com/softistx/nxgt-core/commit/3ab148e79a37769c72b8c9e8b1a1e07fff03afe0) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `createErrorHandler` recognises the 5.0 `PolicyRefusal` of `@softistx/security` by its registered brand symbol (no import of `@softistx/security`), translates its `messageKey` and answers its status with the same body as a `CustomException`. It takes effect with `@softistx/security` 5.0 and relies on the new `@softistx/shared-exceptions` minor. It now depends on `@softistx/security` `^5`: bump `@softistx/security` to 5 in the same change, so the app installs one copy of it and its policy types match those this package uses (see the [migration guide](https://github.com/softistx/nxgt-core/blob/develop/packages/security/docs/guide/migrating-to-5.md)).

### Patch Changes

- Updated dependencies [[`3ab148e`](https://github.com/softistx/nxgt-core/commit/3ab148e79a37769c72b8c9e8b1a1e07fff03afe0), [`050b3b1`](https://github.com/softistx/nxgt-core/commit/050b3b149d9dc0e1549dfeb10ff02f50bfa09f9e), [`c2b3983`](https://github.com/softistx/nxgt-core/commit/c2b39837162e51935731a7e0d7e3a39a33c1d753), [`7cce51d`](https://github.com/softistx/nxgt-core/commit/7cce51d50fb09388e4758b84761cc356fb481e16), [`639946b`](https://github.com/softistx/nxgt-core/commit/639946bfb8ce289efa0f85bfe886b4607e6c90cb)]:
  - @softistx/shared-exceptions@1.3.0
  - @softistx/security@5.0.0

## 4.5.0

### Minor Changes

- [#356](https://github.com/softistx/nxgt-core/pull/356) [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/shared-hono` (npm) to `@softistx/shared-hono` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared-hono` with `@softistx/shared-hono` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

  ```toml
  [install.scopes]
  "@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
  ```

  `@nxgt/shared-hono` gets no new version.

### Patch Changes

- Updated dependencies [[`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7)]:
  - @softistx/i18n@3.2.0
  - @softistx/security@4.4.0
  - @softistx/shared-exceptions@1.2.0
  - @softistx/shared-logging@2.1.0
  - @softistx/shared-mongo@1.3.0
  - @softistx/shared@1.2.0

## 4.4.0

### Minor Changes

- [#310](https://github.com/softistx/nxgt-core/pull/310) [`b0a632f`](https://github.com/softistx/nxgt-core/commit/b0a632fa015beeaa5151e6dfc4b32802a88f45cf) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `c.get('language')` is typed `string`, following `@nxgt/i18n` 3.0, where `Language` is any registered language rather than `'en' | 'fr'`. Code that assigned it to `'en' | 'fr'` now narrows it itself, for example with `SUPPORTED_LANGUAGES.includes()`. Runtime behaviour is unchanged.

### Patch Changes

- Updated dependencies [[`c9269f2`](https://github.com/softistx/nxgt-core/commit/c9269f29506896877a81d5b39d1f7b532efea3bb)]:
  - @nxgt/i18n@3.0.0
  - @nxgt/shared-exceptions@1.1.2
  - @nxgt/shared-mongo@1.2.3

## 4.3.2

### Patch Changes

- [#283](https://github.com/softistx/nxgt-core/pull/283) [`6963eea`](https://github.com/softistx/nxgt-core/commit/6963eea9c69d44868b3ba9db4a59c2f1886a87ad) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `createErrorHandler` keeps the headers of an `HTTPException` thrown with a `res`. `basicAuth` and `bearerAuth` answered 401 without their `WWW-Authenticate` header, and a `Retry-After` or `Set-Cookie` put on the response was lost. The body stays the handler's JSON, so the headers describing the replaced body, and the hop-by-hop ones, are not copied. A browser calling a `basicAuth` route now receives `WWW-Authenticate: Basic` on a 401, which can open its login dialog.

## 4.3.1

### Patch Changes

- [#266](https://github.com/softistx/nxgt-core/pull/266) [`d5c1502`](https://github.com/softistx/nxgt-core/commit/d5c150211949a61ed2dd57384e048a66acfff1bb) Thanks [@SteveGT96](https://github.com/SteveGT96)! - This package's own log lines now read `[app]` by default through `@nxgt/shared-logging` 2.0.0; set `LOG_TAG` to keep your previous label.
- Updated dependencies [[`949157c`](https://github.com/softistx/nxgt-core/commit/949157c3c69c3e4bde922fa5cc9cd86d6c91e68b), [`d35aa47`](https://github.com/softistx/nxgt-core/commit/d35aa47afaa4deef218dbfd22946d1b35d72e388), [`d5c1502`](https://github.com/softistx/nxgt-core/commit/d5c150211949a61ed2dd57384e048a66acfff1bb)]:
  - @nxgt/shared-exceptions@1.1.1
  - @nxgt/shared-mongo@1.2.1
  - @nxgt/shared@1.1.1
  - @nxgt/security@4.3.1
  - @nxgt/shared-logging@2.0.0

## 4.3.0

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

## 4.2.0

### Minor Changes

- [#236](https://github.com/softistx/nxgt-core/pull/236) [`9d30249`](https://github.com/softistx/nxgt-core/commit/9d30249fec0a0138d2fafc23fc552c1c2cc17ace) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `createErrorHandler()` is now secure by default: it sends `debugMessage` (a `CustomException`'s own, an `HTTPException`'s stack, or an `Error`'s message) only when the raw `NODE_ENV` is explicitly `development` or `test`. Under `production`, any other value, or an **unset** `NODE_ENV`, the body carries only `status`, `message` (translated, or an `HTTPException`'s own) and `timestamp`. The detail and the stack go to the logger instead, which logs both whatever `showStackInDev` and `showStackInTest` say.

  Behaviour change: an unset `NODE_ENV` used to count as `development` and answered the detail, so a service deployed without `NODE_ENV` leaked it. It no longer does. A local developer who wants the detail must set `NODE_ENV=development` (or `test`) for the run. `env.NODE_ENV` and its `development` default are unchanged, so `oryAuth`'s mock-header gate behaves as before; the handler reads the raw value instead.

  Security: an error response outside development and test no longer includes internal error detail. A client that read `debugMessage` from such a response should read `status` and `message`.

### Patch Changes

- Updated dependencies [[`5e3fb97`](https://github.com/softistx/nxgt-core/commit/5e3fb97b41a79e9d64d5e4331d67c24790aa2659)]:
  - @nxgt/shared-logging@1.0.5

## 4.1.2

### Patch Changes

- [#216](https://github.com/softistx/nxgt-core/pull/216) [`b33a8ec`](https://github.com/softistx/nxgt-core/commit/b33a8ec6241a7093498e6f93ed0c51f53482a6c3) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Security: `secured()` no longer lets a confidential client (a `clientId` and no `username`) through on `roles: ['ADMIN']`. The ADMIN-role bypass ran before the client check, so a client principal carrying that role passed every guard without the `SCOPE_*` authority the guard asked for — contrary to the guard's own documentation. A confidential client is now held to its `SCOPE_*` authorities only, ADMIN role or not. Users keep the ADMIN bypass unchanged. A client that relied on the role needs the scope the route names.
- Updated dependencies [[`c8d24fb`](https://github.com/softistx/nxgt-core/commit/c8d24fb147c49cc1d868bb0377a6d6f2d41d5b6d), [`3cfbc48`](https://github.com/softistx/nxgt-core/commit/3cfbc48714a0edcf128f7af596e5b5e18462b6f9), [`29aa7c6`](https://github.com/softistx/nxgt-core/commit/29aa7c69eb052f9a655ac2028c169869525c786c), [`a76b303`](https://github.com/softistx/nxgt-core/commit/a76b303b790c8c36ee123fd36013613686fd55fb)]:
  - @nxgt/security@4.2.2

## 4.1.1

### Patch Changes

- [#183](https://github.com/softistx/nxgt-core/pull/183) [`46d6137`](https://github.com/softistx/nxgt-core/commit/46d61372f3551c97bc6dd9be93b011a792cd4845) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `rateLimiter` and `oryPrincipalFromMock` omit a key instead of passing `undefined` (`store`, `prefix`, `identity`, `clientId`, `name.first`, `name.last`). Every reader uses `?.` or a default, so behaviour is the same.

  `gateway-trust` omits `call` when it is undefined.
- Updated dependencies [[`750a1f7`](https://github.com/softistx/nxgt-core/commit/750a1f7a447d5c558b16ab021a612ad6ce3aedd7)]:
  - @nxgt/security@4.2.1
  - @nxgt/shared@1.0.6
  - @nxgt/shared-exceptions@1.0.6
  - @nxgt/shared-mongo@1.1.6

## 4.1.0

### Minor Changes

- [#169](https://github.com/softistx/nxgt-core/pull/169) [`e307f99`](https://github.com/softistx/nxgt-core/commit/e307f99c98775754516d113ff918d0c3963c151c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@nxgt/i18n` no longer reads the Hono request context: `getLanguage()` asks the language sources registered with `registerLanguageSource()`, then `localStorage`, then the fallback, and the package no longer depends on `hono`. `@nxgt/shared-hono` registers the Hono source (`honoLanguageSource`, `useHonoLanguage()`) when imported and declares `c.get('language')`; `@nxgt/shared-graphql`'s `createYogaHono()` registers it too. An app on `@nxgt/shared-hono` sees no difference; one that used `@nxgt/i18n` beside Hono without it calls `useHonoLanguage()`.

### Patch Changes

- Updated dependencies [[`e307f99`](https://github.com/softistx/nxgt-core/commit/e307f99c98775754516d113ff918d0c3963c151c)]:
  - @nxgt/i18n@2.0.0
  - @nxgt/shared-exceptions@1.0.5
  - @nxgt/shared-mongo@1.1.5

## 4.0.0

### Major Changes

- [#164](https://github.com/softistx/nxgt-core/pull/164) [`91261fd`](https://github.com/softistx/nxgt-core/commit/91261fd32566bfbdab1894bb2508a15777a9cede) Thanks [@SteveGT96](https://github.com/SteveGT96)! - 4.0: the caller comes only from a verified source. Every break has a before and after in [Migrating to 4.0](https://github.com/softistx/nxgt-core/blob/develop/packages/shared-hono/docs/guide/migrating-to-4.md).
  - **Security — `currentUser()` no longer trusts the `X-User-*` headers.** It built the caller from `X-User-Id`, `X-User-Authorities`, `X-Roles`, `X-Client-Id` and the rest on every request, and a client writes its own headers, so a client reaching a service directly could name itself anyone, with any authority. **`currentUser()` now takes `{ trustedGateway }` and reads the headers only for a request it vouches for**; `gatewaySecret({ secret, header? })` is the stock proof (a header compared in constant time, `x-gateway-secret` by default, a secret of at least 16 characters) — the same function `@nxgt/shared-graphql` 3.0 uses, re-exported from `@nxgt/security/gateway`. **Without a `trustedGateway`, `currentUser()` throws a `TypeError` when called.** A request without the proof is ignored, not refused: it is anonymous, and `secured()` answers it 401.
  - **`oryAuth(ory)` reads a route spec's mock `X-User-*` headers only with `oryAuth(ory, { trustedGateway })`**, and still only under `NODE_ENV=test`: a deployment running with `NODE_ENV=test` answered forged headers as the caller they named.
  - **`principalFromMockHeaders(ctx, { trustedGateway })` requires the option, and returns a `Promise`.**
  - `mockAuthMiddleware(user, { secret })` and `openfetchServiceUser({ secret })` send the gateway's proof; without it a service on 4.0 sees an anonymous caller.
  - New exports: `gatewaySecret`, `GATEWAY_SECRET_HEADER`, `requireGatewayTrust`, and the types `GatewayTrust`, `GatewayTrustOptions`, `GatewaySecretOptions`, `HeaderReader`, `CurrentUserOptions`, `OryAuthOptions`. The package now ships a `docs/` folder: the migration guide, troubleshooting and a roadmap.

### Patch Changes

- Updated dependencies [[`91261fd`](https://github.com/softistx/nxgt-core/commit/91261fd32566bfbdab1894bb2508a15777a9cede)]:
  - @nxgt/security@4.2.0

## 3.1.0

### Minor Changes

- [#162](https://github.com/softistx/nxgt-core/pull/162) [`a0bc3e3`](https://github.com/softistx/nxgt-core/commit/a0bc3e3fc38544037f98438e3c06012a1d3e908b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@nxgt/ory-sdk` is peered `>=0.1.0 <1` (was `>=0.1.0`), so a breaking 1.0 of the SDK is not admitted before a release here has tested it. Every published `@nxgt/ory-sdk` (0.1.0 to 0.1.3) is inside the range, so no install changes today; it is a minor rather than a major for that reason. The READMEs no longer point at `@nxgt/shared-graphql`'s `@check`, removed in its 3.0.

### Patch Changes

- Updated dependencies [[`a0bc3e3`](https://github.com/softistx/nxgt-core/commit/a0bc3e3fc38544037f98438e3c06012a1d3e908b)]:
  - @nxgt/security@4.1.0

## 3.0.1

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

## 3.0.0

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

## 2.1.1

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

## 2.1.0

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

## 2.0.0

### Major Changes

- [#31](https://github.com/softistx/nxgt-core/pull/31) [`7484245`](https://github.com/softistx/nxgt-core/commit/74842456e4819b40cd4c6c3c2a1f2c932823f792) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `useOry` is now `oryChecks`.

  The middleware that mounts the per-request Keto answer cache was named after
  the Yoga plugin it mirrors, `useKetoChecks`. That prefix is React's, and
  Biome's `rules-of-hooks` fires on `useOry(ory)` in an app's `src/index.ts` —
  in **every** consumer, since it is called at module scope where the app is
  assembled. The first app to adopt it hit that immediately.

  `use` is the Hono method you pass a middleware to, not part of a middleware's
  name: this package's others are `oryAuth`, `secured`, `acceptQuery`. So:

  ```ts
  app.use('*', oryAuth(ory), oryChecks(ory), servicesProvider());
  ```

  which also reads as the pair it is. `useKetoChecks` in `@nxgt/shared-graphql`
  keeps its name, because on the Yoga side `use*` genuinely is the plugin
  convention.

  Major, though `oryChecks` shipped four hours ago as `useOry` in 1.2.0 and has
  no consumer on the registry yet. Renaming an export is a break whether or not
  anyone has taken the break, and a version number that says otherwise is worse
  than a major nobody needs.

## 1.2.1

### Patch Changes

- [#29](https://github.com/softistx/nxgt-core/pull/29) [`98ea0ce`](https://github.com/softistx/nxgt-core/commit/98ea0cefb19cb0fe2da8a65fd41968102147168c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Export `KetoChecker`, the type an app needs to hold the checker.

  `useOry(ory)` puts a per-request Keto checker on the context, and the point of
  it is that the app's own `<m>.access.ts` takes that checker rather than the
  `ory` instance — which means the app has to name its type. `@nxgt/shared-graphql`
  exported `KetoChecker` from the first release; this package only had the shape
  inlined in its `ContextVariableMap`, so the symmetry the two integrations are
  built on broke at the type level and a consumer had to hand-write the signature.

  Same shape, now named once and used by the declaration too.

## 1.2.0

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

## 1.1.0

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

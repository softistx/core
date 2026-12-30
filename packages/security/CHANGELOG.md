# @nxgt/security

## 5.0.7

### Patch Changes

- [#509](https://github.com/softistx/core/pull/509) [`cfcd502`](https://github.com/softistx/core/commit/cfcd5021c53fd2db33c2627c9762e0a47afeeb5a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The declarations now resolve under `moduleResolution: "nodenext"`: their
  relative imports end in `.js`. Nothing in the API changes.

## 5.0.6

### Patch Changes

- [#502](https://github.com/softistx/core/pull/502) [`683d71f`](https://github.com/softistx/core/commit/683d71fe3019e6da72632fd2025a214e6bf63320) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The remote policy pull no longer follows redirects: a 3xx answer fails the pull with `FETCH_FAILED`, so the bearer `token` never travels to a redirect's target. If your publisher redirects, point `url` at the final address. ([#485](https://github.com/softistx/core/issues/485))

## 5.0.5

### Patch Changes

- [#497](https://github.com/softistx/core/pull/497) [`a657644`](https://github.com/softistx/core/commit/a6576442f6567c95ab635f8e42ea1b760ecb61f9) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump runtime dependencies to their latest patch and minor versions (jose, bullmq, bunqueue, ioredis, graphql-ws, ws, bson, mongoose, intl-messageformat, snakecase-keys, @modelcontextprotocol/server, @apollo/subgraph).

## 5.0.4

### Patch Changes

- [`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publish the package publicly on npmjs: `publishConfig.access` is now `public` and the repository is open source.

## 5.0.3

### Patch Changes

- [#483](https://github.com/softistx/core/pull/483) [`7ea803b`](https://github.com/softistx/core/commit/7ea803bdfdfdaeb9aa899ab8e1b633ac164e2d2e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump jose, yaml and zod to their latest patch and minor versions.

## 5.0.2

### Patch Changes

- [#435](https://github.com/softistx/nxgt-core/pull/435) [`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publishes publicly to npmjs: `publishConfig` is now `{ registry: "https://registry.npmjs.org", access: "public" }`. An app that still maps `@softistx` to npm.softistx.com keeps installing unchanged, since that registry proxies npmjs.

## 5.0.1

### Patch Changes

- [#396](https://github.com/softistx/nxgt-core/pull/396) [`65eca69`](https://github.com/softistx/nxgt-core/commit/65eca69c2d0ee375b592ca265eabe746b189cbe5) Thanks [@SteveGT96](https://github.com/SteveGT96)! - 5.0.x is published to GitHub Packages only. The README and the migration guide no longer point to npm: install with the `@softistx` scope entry and a token, as in 4.x.

## 5.0.0

### Major Changes

- [#387](https://github.com/softistx/nxgt-core/pull/387) [`7cce51d`](https://github.com/softistx/nxgt-core/commit/7cce51d50fb09388e4758b84761cc356fb481e16) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@softistx/security` now depends on no other `@softistx/*` package: the internal shared packages it used for its exception class, its logger and its claims key are gone from its dependencies. See the [migration guide](https://github.com/softistx/nxgt-core/blob/develop/packages/security/docs/guide/migrating-to-5.md) for before and after code.
  - `policyGuard` refuses by throwing a `PolicyRefusal` (exported from `@softistx/security/integrations/hono`), an `HTTPException` carrying `errorCode`, `messageKey` and `debugMessage`, instead of a `CustomException`: 401 `UNAUTHENTICATED`, 403 `FORBIDDEN`, 404 `NOT_FOUND` (a `keto`/`relations` rung with `onDeny: NOT_FOUND`) and 503 `SERVICE_UNAVAILABLE` (a `PolicySource` holding no policy). `PolicyRefusal.is(err)` recognises one by its registered brand, across copies of the package. A refusal now answers its own status even with no error handler: `CustomException` extended `Error`, so Hono's default handler answered it 500.
  - `applyGraphqlPolicy` no longer sends the rule's reason to GraphQL clients. A refusal's `message` is its i18n key (`errors.forbidden` for a plain DENY, which used to answer the reason itself) and `extensions` drop `reason`, keeping `code` (and `http.status` 503 for an outage). The reason goes to `logger.error` and stays on the error as `debugMessage`; the error carries the `PolicyRefusal` brand, `status`, `messageKey` and `errorCode`, so an error mask that recognises the brand can translate `messageKey` and show `debugMessage` in development only.
  - The guard reads the claims from `ctx.get(POLICY_CLAIMS_KEY)` (`'X-Claims'`), or from the new `getClaims(ctx)` option.
  - `hono` is now an optional peer dependency, needed only by `…/integrations/hono`.
  - `graphql` is now an optional peer dependency (`^16.9.0 || ^17.0.0`) instead of a dependency, needed only by `…/policy/graphql` and `…/policy/coverage`, so the guard uses the app's own copy of `graphql`.
  - `policyGuard` and `applyGraphqlPolicy` log nothing by default: pass `logger` (a `PolicyLogger`, `{ info, warn, error }`) to keep the decision and outage logs. `remotePolicy()` already logged nothing by default; `RemotePolicyLogger` is now an alias of `PolicyLogger`.

  Migration:
  - An error handler that matched `CustomException` for policy refusals: match `PolicyRefusal.is(err)` in your own `app.onError` and answer `err.status` with `err.messageKey`.
  - A service importing `@softistx/security/integrations/hono` adds `hono` to its own dependencies.
  - A GraphQL app installs `graphql` itself (16.9+ or 17).
  - Your auth middleware sets the claims with `ctx.set(POLICY_CLAIMS_KEY, claims)`, or pass `getClaims`.
  - A GraphQL client that read `extensions.reason` or a FORBIDDEN message text: match `extensions.code`; read the reason in the logs.
  - To keep the logs: `policyGuard(rules, { logger })`, `applyGraphqlPolicy(schema, rules, { logger })`.

- [#385](https://github.com/softistx/nxgt-core/pull/385) [`639946b`](https://github.com/softistx/nxgt-core/commit/639946bfb8ce289efa0f85bfe886b4607e6c90cb) Thanks [@SteveGT96](https://github.com/SteveGT96)! - A rules document now rejects unknown top-level keys at construction: `parseRules`, `loadRulesFromFile`, `policyGuard` and `applyGraphqlPolicy` throw an error naming the key, where they used to strip it silently. Keys starting with `x-` are accepted (for YAML anchors) and dropped from the parsed output. The shipped `schema/rules.schema.json` declares them with `patternProperties`.

  Migration: unknown top-level keys now throw; rename typos, keep extension blocks under an `x-` prefix. `RulesSchema` is now a `ZodPipe` (`z.preprocess` that drops the `x-` keys, then the strict object), so `.shape`, `.extend`, `.pick` and `.strict` are gone from it: use `RulesSchema.out` for the strict object schema (it does not drop `x-` keys), or compose `zGlobalConfig`, `zRestRules` and `zGraphqlRules`; `RulesSchema.parse` and `Rules` are unchanged. See the [migration guide](https://github.com/softistx/nxgt-core/blob/develop/packages/security/docs/guide/migrating-to-5.md#unknown-top-level-keys-throw).

### Patch Changes

- [#384](https://github.com/softistx/nxgt-core/pull/384) [`050b3b1`](https://github.com/softistx/nxgt-core/commit/050b3b149d9dc0e1549dfeb10ff02f50bfa09f9e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The roadmap lists the remote policy as shipped in 4.7.0.

- [#390](https://github.com/softistx/nxgt-core/pull/390) [`c2b3983`](https://github.com/softistx/nxgt-core/commit/c2b39837162e51935731a7e0d7e3a39a33c1d753) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Also published to the public npm registry (`https://registry.npmjs.org`, public access), so it installs without a GitHub token: `bun add @softistx/security` with no `@softistx` scope entry in `bunfig.toml`. Every version still goes to GitHub Packages too, so an install that maps `@softistx` to `https://npm.pkg.github.com` keeps working unchanged. See the [migration guide](https://github.com/softistx/nxgt-core/blob/develop/packages/security/docs/guide/migrating-to-5.md#install-from-npm-or-from-github-packages).

## 4.7.0

### Minor Changes

- [#378](https://github.com/softistx/nxgt-core/pull/378) [`4fb5a47`](https://github.com/softistx/nxgt-core/commit/4fb5a471415eadbd1daae3449ef6601f28a41837) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `policyGuard` and `applyGraphqlPolicy` accept a `PolicySource` (such as `remotePolicy()`) as well as raw rules. Each request is decided against `source.current()`, so rules swap without a restart. While the source holds no policy the guards fail closed: REST answers 503 and GraphQL returns an error with `extensions.code` `SERVICE_UNAVAILABLE` (`extensions.http.status` 503). In source mode every GraphQL field is wrapped, including each subscription's `subscribe`, and uncovered root fields are denied under `unmatched: deny`; the `strict` non-null check is skipped since the rules are unknown at wrap time. Raw rules behave as before. An object that looks like a source but was not built with `policySource()` throws instead of being read as rules. Each withdrawal is logged once, and `strict: true` in source mode logs a warning.

- [#377](https://github.com/softistx/nxgt-core/pull/377) [`549674a`](https://github.com/softistx/nxgt-core/commit/549674a20eaa4a24da251cd544702e72579d5be2) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add `@softistx/security/policy/remote`: `remotePolicy()` is a `PolicySource` that pulls rules signed as a compact JWS (RS256, PS256, ES256 or EdDSA, checked for `typ`, `aud`, `exp`, `nbf`, `iss` when `issuer` is given, and a never-decreasing `ver`), holds the last good copy through outages, aborts a pull after `timeoutMs`, and accepts a `PolicyStore` (`filePolicyStore(path)` ships) so a restart serves the policy before any network call. A restored copy is provisional until it is verified against the live keys, then promoted or dropped; it can be pinned with `trustedKeys` and is withdrawn beyond `maxStaleMs` past its expiry, also while serving. Give `jwksUri`, `issuer`, or both. Rules go through the restricted profile. A withdrawn policy (expired beyond `maxStaleMs`, or refused by the live keys) reaches `subscribe` listeners as `null`. A held copy past its expiry beyond `maxStaleMs` is reported as `EXPIRED`. Options are validated at construction, throwing `RemotePolicyConfigError`: `timeoutMs` and `intervalMs` must be whole milliseconds from 1 to 2147483647, and `maxStaleMs` must be above 0 or `Infinity`. `TOO_LARGE` (1 MiB) covers the policy, the key set and the discovery document. and a hung store, discovery or key fetch can no longer block the next cycle. `remotePolicy()` also refuses, as `CLAIMS`, other rules at the floor's `ver` after a withdrawal. `jose` loads only for users of this subpath.

- [#376](https://github.com/softistx/nxgt-core/pull/376) [`a80c154`](https://github.com/softistx/nxgt-core/commit/a80c15425dc921a40df81f8712a0f2139b387132) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add the `PolicySource` port (`current()`, `subscribe()`, `isPolicySource`, `policySource(impl)` which validates and binds your implementation; a `subscribe` listener receives the new policy, or `null` when the source withdraws its policy, and `current()` is authoritative) and `staticPolicySource(raw, { profile? })` to `@softistx/security/policy`, and a restricted rules profile: `parseRules(raw, { profile: 'restricted' })` and `RestrictedRulesSchema` accept only `public`, `authenticated`, `permissions` and `relations`, refuse `expression`, `authorities`, `keto`, providers, `cors` and `rateLimit` with an error naming the section and path, and force `global.unmatched` to `deny`. `RestrictedRulesError`, `assertRestrictedRules` and the `ParseRulesOptions` type are exported. The default profile is unchanged.

## 4.6.0

### Minor Changes

- [#369](https://github.com/softistx/nxgt-core/pull/369) [`0592e34`](https://github.com/softistx/nxgt-core/commit/0592e34eb0133367358819449440e362a39ca21f) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `global.unmatched: deny` now covers GraphQL: `applyGraphqlPolicy` refuses every `Query`, `Mutation` and `Subscription` root field no rule names (`UNAUTHENTICATED` for an anonymous caller, `FORBIDDEN` otherwise), with or without a `graphql:` block, and `compilePolicy` no longer throws on a document that carries both `unmatched: deny` and a `graphql:` block. Introspection stays open. Subscription fields now have `subscribe` checked as well as `resolve`, so a denied subscription never creates its async iterator. New options `fieldResolver` and `subscribeFieldResolver` give the fallback for a guarded field with no resolver of its own; a server using execution-level resolvers must pass the same ones.

  Add `coverage(policy, operations)` and `graphqlOperations(schema | sdl)` in the new `@softistx/security/policy/coverage` subpath (no Bun-only imports): which REST (`METHOD path`) and GraphQL (`Type.field`) operations are covered, public, uncovered, and which rules are stale.

  Behaviour changes: a document that used to fail to compile for combining `unmatched: deny` with `graphql:` now compiles and denies uncovered root fields, and a REST-only `deny` document passed to `applyGraphqlPolicy` now denies every root field. A rule on a Subscription field is now also evaluated at `subscribe`, where `source` is the root value (at `resolve`, per event, it is the event payload), so a rule reading `source` can refuse at subscribe time. Under `deny`, `unnamedOperations()` now also reports a path whose only rule is on `HEAD`.

## 4.5.0

### Minor Changes

- [#367](https://github.com/softistx/nxgt-core/pull/367) [`4728205`](https://github.com/softistx/nxgt-core/commit/4728205d7a29a9a2998901b1ce67b0f5844ea010) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add a `permissions` rule term (named permissions as alternatives, held when in `scope` and in the `permissions` claim when present), a backend-neutral `relations` term checked through a batched `RelationChecker` port, and `oryRelations()` in `integrations/{hono,graphql}/ory`. `keto` rules keep working as an alias and `ketoPermissions()` is now `oryRelations()` under its old name.

  Type change for custom providers: `PolicyPermissions.evaluatePermissions` is now optional (a provider may supply only `checkRelations`), so code that reads it must handle `undefined`.

### Patch Changes

- [#366](https://github.com/softistx/nxgt-core/pull/366) [`3e188c9`](https://github.com/softistx/nxgt-core/commit/3e188c9c8e85f4c813f5fc5a396530157e443906) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship a `docs/` folder with the package's roadmap.

## 4.4.0

### Minor Changes

- [#356](https://github.com/softistx/nxgt-core/pull/356) [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/security` (npm) to `@softistx/security` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/security` with `@softistx/security` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

  ```toml
  [install.scopes]
  "@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
  ```

  `@nxgt/security` gets no new version.

### Patch Changes

- Updated dependencies [[`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7), [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7)]:
  - @softistx/shared-exceptions@1.2.0
  - @softistx/shared-logging@2.1.0
  - @softistx/shared@1.2.0

## 4.3.1

### Patch Changes

- [#266](https://github.com/softistx/nxgt-core/pull/266) [`949157c`](https://github.com/softistx/nxgt-core/commit/949157c3c69c3e4bde922fa5cc9cd86d6c91e68b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The README, the published type declarations and the source comments name the consumer repositories and applications generically. No code change in this entry.

- [#266](https://github.com/softistx/nxgt-core/pull/266) [`d5c1502`](https://github.com/softistx/nxgt-core/commit/d5c150211949a61ed2dd57384e048a66acfff1bb) Thanks [@SteveGT96](https://github.com/SteveGT96)! - This package's own log lines now read `[app]` by default through `@nxgt/shared-logging` 2.0.0; set `LOG_TAG` to keep your previous label.
- Updated dependencies [[`949157c`](https://github.com/softistx/nxgt-core/commit/949157c3c69c3e4bde922fa5cc9cd86d6c91e68b), [`d35aa47`](https://github.com/softistx/nxgt-core/commit/d35aa47afaa4deef218dbfd22946d1b35d72e388), [`d5c1502`](https://github.com/softistx/nxgt-core/commit/d5c150211949a61ed2dd57384e048a66acfff1bb)]:
  - @nxgt/shared-exceptions@1.1.1
  - @nxgt/shared@1.1.1
  - @nxgt/shared-logging@2.0.0

## 4.3.0

### Minor Changes

- [#245](https://github.com/softistx/nxgt-core/pull/245) [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Accepts TypeScript 7 as well as 6: the `typescript` peer is now `^6.0.3 || ^7.0.0`, the same range in every `@nxgt/*` package, so the set installs with either and no peer conflict. The package does not use TypeScript at runtime; its built JavaScript and declarations are checked under both. Nothing changes under TypeScript 6.

### Patch Changes

- Updated dependencies [[`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc), [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc), [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc)]:
  - @nxgt/shared-exceptions@1.1.0
  - @nxgt/shared-logging@1.1.0
  - @nxgt/shared@1.1.0

## 4.2.2

### Patch Changes

- [#218](https://github.com/softistx/nxgt-core/pull/218) [`c8d24fb`](https://github.com/softistx/nxgt-core/commit/c8d24fb147c49cc1d868bb0377a6d6f2d41d5b6d) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `unnamedOperations` reports an `ALL` route on an exact path (`app.all('/doc', …)`) unless every method the rules schema knows is named for it. A middleware mounted on an exact path in front of a later route on that path (`app.use('/doc', mw)` then `app.get('/doc', …)`) is still skipped, as is `ALL` on a wildcard path. `OperationRef` takes an optional `handler`, which a Hono `app.routes` entry already carries.

- [#218](https://github.com/softistx/nxgt-core/pull/218) [`3cfbc48`](https://github.com/softistx/nxgt-core/commit/3cfbc48714a0edcf128f7af596e5b5e18462b6f9) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `policyGuard` reads `req.query` and `req.cookies` through `c.req.query()` and `getCookie()`, as the handler does — first value of a repeated name, decoded, cookie quotes stripped — and detects a JSON body as Hono's validator does (`application/json` or `application/<x>+json`, any case).

- [#218](https://github.com/softistx/nxgt-core/pull/218) [`29aa7c6`](https://github.com/softistx/nxgt-core/commit/29aa7c69eb052f9a655ac2028c169869525c786c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - A HEAD request is checked against the GET rule as well as its own: servers answer HEAD by running the GET route, so a HEAD request passes only when the GET evaluation for its path allows it — the `global.unmatched` fallback included — and its `HEAD` rule, when one matches, allows it too. A rules file that names only `GET` covers HEAD; a `HEAD` entry can restrict that, never relax it. `evaluateRest`, and so `policyGuard`, and `unnamedOperations` all apply this.

- [#218](https://github.com/softistx/nxgt-core/pull/218) [`a76b303`](https://github.com/softistx/nxgt-core/commit/a76b303b790c8c36ee123fd36013613686fd55fb) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `policyGuard` and `applyGraphqlPolicy` now call the `permissions` provider only when the matched rule carries a `keto` term, once per request or field resolution. Before, they called it on every request (every policed field), so `ketoPermissions()` failed with "a rule carries a `keto` check" on routes and fields that ask Keto nothing when `oryChecks(ory)` / `useKetoChecks(ory)` was not mounted for them. A rule that does carry a `keto` term still fails with that error.

## 4.2.1

### Patch Changes

- [#183](https://github.com/softistx/nxgt-core/pull/183) [`750a1f7`](https://github.com/softistx/nxgt-core/commit/750a1f7a447d5c558b16ab021a612ad6ce3aedd7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Declarations changed when the repository's TypeScript config became strict (`exactOptionalPropertyTypes`, `noPropertyAccessFromIndexSignature`, `noImplicitOverride`, `noImplicitReturns`, `noUnused*`, `useDefineForClassFields`). Every change is a widening of an input type or a narrowing of an output that was always set; none breaks a consumer:
  - `@nxgt/security`: `KetoRung.message`, `KetoDeps.evaluatePermissions` and `KetoDeps.subject` accept an explicit `undefined`.
  - `@nxgt/shared`: `assign()` takes sources whose properties may be an explicit `undefined`, which it already skipped.
  - `@nxgt/shared-exceptions`: `CustomException#debugMessage` is typed `string | null | undefined`.
  - `@nxgt/shared-mongo`: every `VALIDATORS.*` result types `message` as a function, not `... | undefined`, since it was always set; the inferred schema-definition types of `audit.model` and `postal-address.model` lose a redundant `| undefined`.

  Two behaviour notes, both invisible to a typed consumer:
  - `@nxgt/shared-mongo` and `@nxgt/shared-exceptions` emit their classes with define semantics (`CustomException`, `MongoCrudService`, `MigrationRunner`, and the `*PaginationOptions` classes), so a field declared without an initialiser is now an own key holding `undefined`. `Object.keys(new OffsetPaginationOptions())` is `['filter', 'sort', 'page', 'size']` where it was `[]`.
  - `@nxgt/security`'s `compilePolicy` omits `global`, `graphql` and `compiledExpression` instead of setting them to `undefined`; every reader uses `?.` or a truthiness test.
- Updated dependencies [[`750a1f7`](https://github.com/softistx/nxgt-core/commit/750a1f7a447d5c558b16ab021a612ad6ce3aedd7)]:
  - @nxgt/shared@1.0.6
  - @nxgt/shared-exceptions@1.0.6

## 4.2.0

### Minor Changes

- [#164](https://github.com/softistx/nxgt-core/pull/164) [`91261fd`](https://github.com/softistx/nxgt-core/commit/91261fd32566bfbdab1894bb2508a15777a9cede) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@nxgt/security/gateway`: `gatewaySecret`, `requireGatewayTrust`, `assertGatewaySecret`, `GATEWAY_SECRET_HEADER` and the `GatewayTrust` types — the one definition of "which gateway may name the caller". `@nxgt/shared-graphql` and `@nxgt/shared-hono` both re-export `gatewaySecret`, `GATEWAY_SECRET_HEADER` and the types, and each wraps `requireGatewayTrust` in a `requireGatewayTrust(options, caller)` of its own, so a gateway's secret means the same thing to a REST and a GraphQL service. The subpath imports nothing.

  `@nxgt/shared-graphql` now re-exports it rather than carrying its own copy. Its exports, their behaviour and their error messages are unchanged.

## 4.1.0

### Minor Changes

- [#162](https://github.com/softistx/nxgt-core/pull/162) [`a0bc3e3`](https://github.com/softistx/nxgt-core/commit/a0bc3e3fc38544037f98438e3c06012a1d3e908b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@nxgt/ory-sdk` is peered `>=0.1.0 <1` (was `>=0.1.0`), so a breaking 1.0 of the SDK is not admitted before a release here has tested it. Every published `@nxgt/ory-sdk` (0.1.0 to 0.1.3) is inside the range, so no install changes today; it is a minor rather than a major for that reason. The READMEs no longer point at `@nxgt/shared-graphql`'s `@check`, removed in its 3.0.

## 4.0.1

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
  - @nxgt/shared@1.0.5

## 4.0.0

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
- Updated dependencies [[`4704393`](https://github.com/softistx/nxgt-core/commit/4704393e3e980e05002d1da52c84055e53fa5c38)]:
  - @nxgt/shared@1.0.4
  - @nxgt/shared-exceptions@1.0.4
  - @nxgt/shared-logging@1.0.4

## 3.2.1

### Patch Changes

- [#57](https://github.com/softistx/nxgt-core/pull/57) [`1154ac6`](https://github.com/softistx/nxgt-core/commit/1154ac642f4a0dd843f78f7637150b0fa7ec87dc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship complete npm pages for every package.

  Each README now has the same shape — what it is, install, subpaths, usage,
  then the traps — and covers the public API a consumer actually imports,
  not just the one-line summary. `@nxgt/security` keeps the engine, keto,
  unmatched, GraphQL wrapper and integrations; it drops only the in-monorepo
  paths and the Oathkeeper paragraph that no longer name anything.
- Updated dependencies [[`1154ac6`](https://github.com/softistx/nxgt-core/commit/1154ac642f4a0dd843f78f7637150b0fa7ec87dc), [`49bb8a3`](https://github.com/softistx/nxgt-core/commit/49bb8a34c1b5002f1f5379c722379c597efe0b83)]:
  - @nxgt/shared-logging@1.0.3
  - @nxgt/shared-exceptions@1.0.3
  - @nxgt/shared@1.0.3

## 3.2.0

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

## 3.1.0

### Minor Changes

- [`af8c124`](https://github.com/softistx/nxgt-core/commit/af8c124eff56d4ef7a72e302be458699322493fa) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `global.unmatched: deny` — the rules file as an exhaustive statement

  A rules document can now say that a REST path no rule names is refused rather
  than let through. `allow` stays the default and every existing document keeps
  its behaviour exactly.

  The decision is taken in `evaluateRest`, not in each guard, so `policyGuard`,
  a gateway's per-service guards and a dry-run `POST /evaluate` inherit it and
  cannot disagree about the same request. The refusal is the ladder that already
  exists — UNAUTHENTICATED for an anonymous caller, DENY otherwise — so nothing
  new reaches a UI, and `reason` names both the path and the flag, because a 403
  on a route nobody thought was guarded is otherwise a long afternoon.

  It is not a security fix: in this parc every unnamed path turned out to be
  covered by `secured()` or by an authentication floor. It is the mechanism that
  makes those other layers visible, and that turns "this file is incomplete and I
  know it" — a real comment in a real production document — into a startup
  failure.

  Turn it on only once the file is exhaustive, and `unnamedOperations` ships
  alongside it so that "exhaustive" is a number rather than a feeling: every
  operation no rule names. Feed it the app's own route table — a Hono
  `app.routes` goes straight in — because that is the mounted surface, which is
  what the guard is actually asked about; `openapiOperations` is the fallback
  and is strictly weaker, since a service can mount routes it never documents.
  It asks the compiled matchers directly, so there are no claims to invent and
  no Keto evaluator to stub. Run it from the app's own suite, get it to zero,
  set the flag, and it stays at zero.

  **`unmatched` is REST-only, and `compilePolicy` throws rather than pretend
  otherwise.** `applyGraphqlPolicy` never wraps a field no rule names, so no
  default could reach it; making one apply would mean wrapping every field of
  every type and enumerating the whole schema to boot. A document carrying both
  `global.unmatched: deny` and a `graphql:` block is refused with a message
  saying so.

## 3.0.0

### Major Changes

- [#41](https://github.com/softistx/nxgt-core/pull/41) [`76cdb22`](https://github.com/softistx/nxgt-core/commit/76cdb22b07a1c843479672cd59180f0ee961d8af) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `keto` term on the GraphQL side, and one wrapper that stops dropping decisions

  A GraphQL rule now carries a `keto` list, the declarative statement of what the
  `@check` directive says on a field: rungs, denials and i18n keys, `view` then
  `edit`. Ids are read from `args.<path>` or `source.<path>` — `source.` being how
  a field on a returned type names its object, e.g. `User.email` guarded by
  `source.id`.

  The field is declared per transport rather than on the shared rule entry,
  because only the id grammar differs and it differs in a way the schema must
  enforce: written once, REST's `param.id` would be accepted under `graphql:`,
  autocompleted, and then resolve nothing at request time. Rule entries on both
  sides are now `.strict()`.

  Everything else is shared in code — `evaluateKetoRungs` walks the rungs,
  short-circuits and maps denials for both evaluators, over the one
  `evaluateRequirement` from `@nxgt/ory-sdk`.

  **Breaking:** `evaluateGraphql` is now `async`, like `evaluateRest`. Callers
  using `applyGraphqlPolicy` need no code change.

  **Breaking, and a fix:** `applyGraphqlPolicy` branched on `DENY` alone, so a
  field under a rule that `evaluateRest` answers 401 for let an anonymous caller
  straight through to its resolver — one rule, two answers depending on the
  transport.
  It now throws `UNAUTHENTICATED` for a caller the floor turned away, and carries
  a Keto rung's code and message onto the `GraphQLError`.

  `stx-sdk` stays an optional peer: the new
  `@nxgt/security/integrations/graphql/keto` entrypoint is the only module on this
  side that imports it.

## 2.0.0

### Major Changes

- [#39](https://github.com/softistx/nxgt-core/pull/39) [`3a9d46c`](https://github.com/softistx/nxgt-core/commit/3a9d46c6e9741b41381ad8e2d3dda3c57e87af34) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ask Keto from a rules file: the `keto` term, and an async `evaluateRest`

  `authorities` asks what a caller carries. It cannot ask what an Ory-native API
  needs to know — may this caller `view` `Bookmark:b1` — a question about one
  object. A REST rule can now carry a `keto` list, in the same `[[A, B], [C]]`
  grammar as the `@check` directive and `ketoCheck()`, each rung with its own
  `onDeny` and `message`. Two rungs, `view` then `edit`, is the 404-then-403
  ladder, written where the rest of the route's policy already lives.

  The DNF walk is `evaluateRequirement` from `@nxgt/ory-sdk`, not a copy, so the
  rules file and the two existing mechanisms cannot come to disagree.

  **Breaking:** `evaluateRest` is now `async` — a Keto term is a remote question.
  Callers using `policyGuard` need no code change, only the version.
  `evaluateGraphql` stays synchronous and accepts no Keto term.

  `EvaluateResult` grows two optional fields, `denial` and `message`, set only by
  a Keto rung; every refusal that existed before keeps answering exactly what it
  did. GraphQL rule entries are now `.strict()`, so a REST-only key that wanders
  into one fails at startup instead of being stripped in silence.

  `stx-sdk` is a new **optional** peer dependency, imported only by the new
  `@nxgt/security/integrations/hono/keto` entrypoint — a service with no `keto`
  term never resolves it.

  The generated JSON Schema moves to `schema/rules.schema.json` and is now in
  `files`, so it ships. Rules files point their `# yaml-language-server:
  $schema=` pragma at `node_modules/@nxgt/security/schema/rules.schema.json`.
  While this package lived inside the consuming monorepo those pragmas pointed
  at its source tree; after the extraction to nxgt-core they resolved to
  nothing, and the completion they exist for had been silently gone from three
  production rules files.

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
  - @nxgt/shared@1.0.2
  - @nxgt/shared-exceptions@1.0.2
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
  - @nxgt/shared@1.0.1
  - @nxgt/shared-exceptions@1.0.1
  - @nxgt/shared-logging@1.0.1

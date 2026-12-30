# @nxgt/i18n

## 3.3.2

### Patch Changes

- [#509](https://github.com/softistx/core/pull/509) [`cfcd502`](https://github.com/softistx/core/commit/cfcd5021c53fd2db33c2627c9762e0a47afeeb5a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The declarations now resolve under `moduleResolution: "nodenext"`: their
  relative imports end in `.js`. Nothing in the API changes.

## 3.3.1

### Patch Changes

- [#504](https://github.com/softistx/core/pull/504) [`7ede6b7`](https://github.com/softistx/core/commit/7ede6b7cda7ac852c5f7a01a41e7c1b074187245) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Ship a docs/ folder (guides and troubleshooting) and correct the README.

## 3.3.0

### Minor Changes

- [#502](https://github.com/softistx/core/pull/502) [`683d71f`](https://github.com/softistx/core/commit/683d71fe3019e6da72632fd2025a214e6bf63320) Thanks [@SteveGT96](https://github.com/SteveGT96)! - An application can type the keys of the catalogues it registers: declare them on the new `LocaleKeys` interface and `translate()` accepts them. ([#332](https://github.com/softistx/core/issues/332))

### Patch Changes

- [#502](https://github.com/softistx/core/pull/502) [`683d71f`](https://github.com/softistx/core/commit/683d71fe3019e6da72632fd2025a214e6bf63320) Thanks [@SteveGT96](https://github.com/SteveGT96)! - French defaults have a non-breaking space (U+00A0) before `?` `:` `;` `!`, and lose a doubled space and a space before a full stop in the `validation` messages. Update a test that compares these strings with plain spaces. ([#331](https://github.com/softistx/core/issues/331))

## 3.2.4

### Patch Changes

- [#497](https://github.com/softistx/core/pull/497) [`a657644`](https://github.com/softistx/core/commit/a6576442f6567c95ab635f8e42ea1b760ecb61f9) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump runtime dependencies to their latest patch and minor versions (jose, bullmq, bunqueue, ioredis, graphql-ws, ws, bson, mongoose, intl-messageformat, snakecase-keys, @modelcontextprotocol/server, @apollo/subgraph).

## 3.2.3

### Patch Changes

- [`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publish the package publicly on npmjs: `publishConfig.access` is now `public` and the repository is open source.

## 3.2.2

### Patch Changes

- [#483](https://github.com/softistx/core/pull/483) [`7ea803b`](https://github.com/softistx/core/commit/7ea803bdfdfdaeb9aa899ab8e1b633ac164e2d2e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump runtime dependencies to their latest patch and minor versions (mongoose 9.13, bullmq 6.7, zod 4.6, hono 4.13.22, intl-messageformat 12.2, and others).

## 3.2.1

### Patch Changes

- [#435](https://github.com/softistx/nxgt-core/pull/435) [`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publishes publicly to npmjs: `publishConfig` is now `{ registry: "https://registry.npmjs.org", access: "public" }`. An app that still maps `@softistx` to npm.softistx.com keeps installing unchanged, since that registry proxies npmjs.

## 3.2.0

### Minor Changes

- [#356](https://github.com/softistx/nxgt-core/pull/356) [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/i18n` (npm) to `@softistx/i18n` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/i18n` with `@softistx/i18n` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

  ```toml
  [install.scopes]
  "@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
  ```

  `@nxgt/i18n` gets no new version.

## 3.1.0

### Minor Changes

- [#314](https://github.com/softistx/nxgt-core/pull/314) [`93847df`](https://github.com/softistx/nxgt-core/commit/93847df7169e2d3f23836ed52b308b210af31075) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Adds `parseMessage`, a `replace` option for `registerCatalogue`, and fixes seven built-in messages.
  - `parseMessage(message)` parses an ICU message the way `translate` formats it. It returns each argument the message uses with its kind: `argument`, `number`, `date`, `time`, `select`, `plural`, `selectordinal` or `tag`. A message that does not parse throws a `MessageSyntaxError`, a `SyntaxError` with the parser's `code`, the `source`, the `offset`, `line` and `column`, and the parser's error as `cause`. A skeleton the parser refuses without a location has the code `INVALID_SKELETON` and no position; one it locates keeps its own code. An app that loads its catalogues from a database can check them without depending on the parser itself ([#312](https://github.com/softistx/nxgt-core/issues/312)). `@formatjs/icu-messageformat-parser` is now a direct dependency, with the same caret range that `intl-messageformat`'s pin falls within, so an install resolves one copy while `intl-messageformat` is current. A lockfile that keeps an older `intl-messageformat` can hold two.
  - `registerCatalogue(language, catalogue, { replace: true })` drops what was registered for that language before registering the new catalogue. A reload can therefore remove a retired key. The package's own messages stay underneath ([#313](https://github.com/softistx/nxgt-core/issues/313)).
  - Seven built-in messages were not valid ICU, so `translate` logged an error and returned their raw text. Five were missing the `}` that closes their plural, and they now format with the arguments they name: `validation.errors.email` and `validation.errors.url` in `en` and `fr`, and `validation.errors.not-null` in `en`. In `fr`, `validation.errors.not-blank` and `validation.errors.not-empty` lose their plural on `length`, which their callers never pass. They now read `Le champ '…' ne doit pas être vide.`, matching English.

## 3.0.0

### Major Changes

- [#310](https://github.com/softistx/nxgt-core/pull/310) [`c9269f2`](https://github.com/softistx/nxgt-core/commit/c9269f29506896877a81d5b39d1f7b532efea3bb) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Languages are open, and catalogues merge deeply.

  **Breaking:**
  - `Language` is `string`, no longer `'en' | 'fr'`. The new `BuiltInLanguage` type is that union. `getLanguage()` returns `string`, so code that narrowed it to the union now narrows it itself.
  - `FALLBACK_LANGUAGE` is removed. Use `getFallbackLanguage()` and `setFallbackLanguage()` instead.
  - `SUPPORTED_LANGUAGES` is a live `readonly string[]`: it grows when a language is registered. `languageFromSources()` returns `string | undefined`, and `LanguageProvider` takes any string.
  - A key missing from the requested language is looked up in the fallback language before the translator answers the key itself. This applies to `translate` and to any `createTranslator`, including a language that has no catalogue at all. A path that leads to a branch rather than a message answers the key.

  **New:**
  - `registerCatalogue(language, catalogue)` merges a catalogue over what that language already has. A new language becomes supported by `getLanguage()` and `translate`, and the package's messages stay under an override.
  - `setFallbackLanguage(language)` changes the language `getLanguage()` answers when nothing names one. It throws a `RangeError` for a language with no catalogue. `getFallbackLanguage()` reads it.
  - `mergeCatalogues(base, ...overrides)` is a deep merge in which the last override wins leaf by leaf. It never changes its inputs and ignores `__proto__`. A spread such as `{ ...resources.en, validation }` replaced the package's whole `validation` branch; this merge keeps the keys the app did not repeat.
  - `registeredCatalogues()` and `supportedLanguages()` read the registered state. Two 3.x copies of the package share it on `globalThis`, and the keys a newer copy ships reach both. A 2.x copy does not share it, so every `@nxgt/*` dependency must resolve `@nxgt/i18n` 3 before a registration reaches it.
  - `registerCatalogue` throws a `TypeError` for an empty name, `__proto__` or a catalogue that is not an object. `mergeCatalogues` throws one for an argument that is not an object.
  - The `Catalogue` type.

## 2.1.0

### Minor Changes

- [#245](https://github.com/softistx/nxgt-core/pull/245) [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Accepts TypeScript 7 as well as 6: the `typescript` peer is now `^6.0.3 || ^7.0.0`, the same range in every `@nxgt/*` package, so the set installs with either and no peer conflict. The package does not use TypeScript at runtime; its built JavaScript and declarations are checked under both. Nothing changes under TypeScript 6.

## 2.0.1

### Patch Changes

- [#213](https://github.com/softistx/nxgt-core/pull/213) [`658ff99`](https://github.com/softistx/nxgt-core/commit/658ff99e2481c99f806509b4ccc837713bb031be) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `buildListStringPatch` and `buildListStringPatchUpdate` refuse a patch that gives more than one of `replace`, `add` and `remove`. Those combinations already failed: they named the path under two operators (`$addToSet`, `$pullAll`, or the `$set` a `replace` becomes), and MongoDB refused the whole update with code 40, "Updating the path 'tags' would create a conflict at 'tags'". A schema with the errors plugin answered that with a generic 400 (`errors.something-went-wrong`), and without it the raw `MongoServerError` surfaced. They now fail early, before any query, with a 400 `CustomException` whose message is `errors.list-patch-one-operation-per-path` (added to `@nxgt/i18n` in English and French) and whose `options.path` names the path. An empty array emits nothing and does not count. Send the operations as separate updates, or resolve the whole list with `resolveListStringPatch`. The return type is unchanged.

## 2.0.0

### Major Changes

- [#169](https://github.com/softistx/nxgt-core/pull/169) [`e307f99`](https://github.com/softistx/nxgt-core/commit/e307f99c98775754516d113ff918d0c3963c151c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@nxgt/i18n` no longer reads the Hono request context: `getLanguage()` asks the language sources registered with `registerLanguageSource()`, then `localStorage`, then the fallback, and the package no longer depends on `hono`. `@nxgt/shared-hono` registers the Hono source (`honoLanguageSource`, `useHonoLanguage()`) when imported and declares `c.get('language')`; `@nxgt/shared-graphql`'s `createYogaHono()` registers it too. An app on `@nxgt/shared-hono` sees no difference; one that used `@nxgt/i18n` beside Hono without it calls `useHonoLanguage()`.

## 1.1.0

### Minor Changes

- [#144](https://github.com/softistx/nxgt-core/pull/144) [`9dcd56d`](https://github.com/softistx/nxgt-core/commit/9dcd56d9c9c4155a2e7384c65210dc2110ca4cfd) Thanks [@SteveGT96](https://github.com/SteveGT96)! - A `browser` export condition, for a client bundle

  `import { translate } from '@nxgt/i18n'` is unchanged, but a bundler that
  resolves the `browser` condition (Vite, Nuxt's client build) now gets an
  entry that never imports `hono/context-storage` — the only thing here that
  is Node-only. `getLanguage()` behaves the same either way: it just drops the
  Hono request-context step there is no request to read in a browser, and
  falls straight to `localStorage`, then `FALLBACK_LANGUAGE`.

  Also moves `intl-messageformat` to `^12.1.2`, to match the version
  `@nxgt/i18n-vue` pins.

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

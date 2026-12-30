# @nxgt/env

## 0.3.3

### Patch Changes

- [#509](https://github.com/softistx/core/pull/509) [`cfcd502`](https://github.com/softistx/core/commit/cfcd5021c53fd2db33c2627c9762e0a47afeeb5a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The declarations now resolve under `moduleResolution: "nodenext"`: their
  relative imports end in `.js`. Nothing in the API changes.

## 0.3.2

### Patch Changes

- [`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publish the package publicly on npmjs: `publishConfig.access` is now `public` and the repository is open source.

## 0.3.1

### Patch Changes

- [#435](https://github.com/softistx/nxgt-core/pull/435) [`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publishes publicly to npmjs: `publishConfig` is now `{ registry: "https://registry.npmjs.org", access: "public" }`. An app that still maps `@softistx` to npm.softistx.com keeps installing unchanged, since that registry proxies npmjs.

## 0.3.0

### Minor Changes

- [#356](https://github.com/softistx/nxgt-core/pull/356) [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/env` (npm) to `@softistx/env` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/env` with `@softistx/env` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:
  
  ```toml
  [install.scopes]
  "@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
  ```
   `@nxgt/env` gets no new version.

## 0.2.0

### Minor Changes

- [#245](https://github.com/softistx/nxgt-core/pull/245) [`551b620`](https://github.com/softistx/nxgt-core/commit/551b6208e432c691f1b3e516cad4e01a522a53bc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Accepts TypeScript 7 as well as 6: the `typescript` peer is now `^6.0.3 || ^7.0.0`, the same range in every `@nxgt/*` package, so the set installs with either and no peer conflict. The package does not use TypeScript at runtime; its built JavaScript and declarations are checked under both. Nothing changes under TypeScript 6.

## 0.1.1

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

## 0.1.0

### Minor Changes

- [#114](https://github.com/softistx/nxgt-core/pull/114) [`16511d2`](https://github.com/softistx/nxgt-core/commit/16511d21af46f2e2b52ccfedc7fab1c5f5ac564e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - A `.env` is generated, not copied.
  
  `@nxgt/env` turns a `.env.example` or `.env.template` into a real `.env`:
  it generates the values only that deployment defines, refuses to invent the ones
  something else issues, and never overwrites a value already in the file.
  
  - `nxgt-env init` writes the file 0600, mirroring the template's own lines so the
    two stay diffable, and fills in only the keys that have no value. Running it
    twice changes nothing; running it after a key was added to the template fills
    in that key alone, which is what makes it safe to call from a `setup` script.
  - `nxgt-env check` is the CI shape: *missing* and *empty* fail, *waiting to be
    pasted* and *not in the template* are reported and do not.
  - `nxgt-env rotate VAR` replaces one generated value, and refuses a key that
    something else issues — rotating those happens where they are issued.
  
  Three buckets, decided in order: an `# @env …` annotation always wins; then the
  manual names (`*_TOKEN`, `*_API_KEY`, `*_ACCESS_KEY`, `*_CLIENT_ID`,
  `*_CLIENT_SECRET`, `*_PRIVATE_KEY`, `*_CERT`, `*_DSN`, `*_LICENSE_KEY`), checked
  first because `*_CLIENT_SECRET` also ends in `_SECRET` and an OAuth server is the
  only thing that knows it; then the generated names (`*_SECRET`, `*_PASSWORD`,
  `*_PASS`, `*_PASSPHRASE`, `*_SALT`, `*_ENCRYPTION_KEY`, `*_SIGNING_KEY`).
  
  A generated value never contains `$`, a space, a quote, a backtick, `\`, `#`, `=`
  or `:`. That alphabet is narrow because of two measured failures on the machine
  this was written for: `export S3_PASSWORD=…$…` exported ten characters of a
  twenty-character password, and a `MONGO_PASSWORD` containing a space was cut at
  the space while bash ran the remainder as a command at every shell start. Both
  truncated values were baked into running containers. Length buys the entropy back.

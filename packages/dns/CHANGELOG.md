# @nxgt/dns

## 0.2.4

### Patch Changes

- [#509](https://github.com/softistx/core/pull/509) [`cfcd502`](https://github.com/softistx/core/commit/cfcd5021c53fd2db33c2627c9762e0a47afeeb5a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The declarations now resolve under `moduleResolution: "nodenext"`: their
  relative imports end in `.js`. Nothing in the API changes.

## 0.2.3

### Patch Changes

- [#502](https://github.com/softistx/core/pull/502) [`683d71f`](https://github.com/softistx/core/commit/683d71fe3019e6da72632fd2025a214e6bf63320) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The Cloudflare provider no longer follows redirects, so the API token never travels to a redirect's target. A 3xx answer now fails with `UNAVAILABLE`.

## 0.2.2

### Patch Changes

- [`b7d1d42`](https://github.com/softistx/core/commit/b7d1d4265581de1ad25644ea373afc899a3c258c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publish the package publicly on npmjs: `publishConfig.access` is now `public` and the repository is open source.

## 0.2.1

### Patch Changes

- [#435](https://github.com/softistx/nxgt-core/pull/435) [`b5e0049`](https://github.com/softistx/nxgt-core/commit/b5e004900f18e9ae788f06396fb0bb932647df82) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publishes publicly to npmjs: `publishConfig` is now `{ registry: "https://registry.npmjs.org", access: "public" }`. An app that still maps `@softistx` to npm.softistx.com keeps installing unchanged, since that registry proxies npmjs.

## 0.2.0

### Minor Changes

- [#356](https://github.com/softistx/nxgt-core/pull/356) [`a52a2f2`](https://github.com/softistx/nxgt-core/commit/a52a2f2a9a8d0ed53c143afb107a0aca666f95c7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/dns` (npm) to `@softistx/dns` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/dns` with `@softistx/dns` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:
  
  ```toml
  [install.scopes]
  "@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
  ```
   `@nxgt/dns` gets no new version.

## 0.1.0

### Minor Changes

- [#351](https://github.com/softistx/nxgt-core/pull/351) [`14e5c77`](https://github.com/softistx/nxgt-core/commit/14e5c771235e04c2c9a891b9fc9ae35551e76830) Thanks [@SteveGT96](https://github.com/SteveGT96)! - First release: a `DnsProvider` interface (find a zone, list, create and update records, with no delete) and a `cloudflare({ token })` implementation. Every failure is a `DnsProviderError` with a code (`AUTH`, `NOT_FOUND`, `RATE_LIMITED`, `INVALID`, `UNAVAILABLE`), and the token never appears in one.

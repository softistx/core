---
'@softistx/security': patch
---

Also published to the public npm registry (`https://registry.npmjs.org`, public access), so it installs without a GitHub token: `bun add @softistx/security` with no `@softistx` scope entry in `bunfig.toml`. Every version still goes to GitHub Packages too, so an install that maps `@softistx` to `https://npm.pkg.github.com` keeps working unchanged. See the [migration guide](https://github.com/softistx/nxgt-core/blob/develop/packages/security/docs/guide/migrating-to-5.md#install-from-npm-or-from-github-packages).

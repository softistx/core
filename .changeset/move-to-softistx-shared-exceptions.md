---
'@softistx/shared-exceptions': minor
---

The package moved from `@nxgt/shared-exceptions` (npm) to `@softistx/shared-exceptions` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared-exceptions` with `@softistx/shared-exceptions` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```
 `@nxgt/shared-exceptions` gets no new version.

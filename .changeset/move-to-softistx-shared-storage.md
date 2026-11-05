---
'@softistx/shared-storage': minor
---

The package moved from `@nxgt/shared-storage` (npm) to `@softistx/shared-storage` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared-storage` with `@softistx/shared-storage` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```
 `@nxgt/shared-storage` gets no new version.

---
'@softistx/shared-logging': minor
---

The package moved from `@nxgt/shared-logging` (npm) to `@softistx/shared-logging` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared-logging` with `@softistx/shared-logging` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```
 `@nxgt/shared-logging` gets no new version.

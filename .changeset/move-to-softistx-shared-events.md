---
'@softistx/shared-events': minor
---

The package moved from `@nxgt/shared-events` (npm) to `@softistx/shared-events` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared-events` with `@softistx/shared-events` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```
 `@nxgt/shared-events` gets no new version.

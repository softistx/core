---
'@softistx/shared-mongo': minor
---

The package moved from `@nxgt/shared-mongo` (npm) to `@softistx/shared-mongo` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared-mongo` with `@softistx/shared-mongo` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```
 `@nxgt/shared-mongo` gets no new version.

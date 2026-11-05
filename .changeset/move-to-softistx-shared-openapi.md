---
'@softistx/shared-openapi': minor
---

The package moved from `@nxgt/shared-openapi` (npm) to `@softistx/shared-openapi` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared-openapi` with `@softistx/shared-openapi` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```
 `@nxgt/shared-openapi` gets no new version.

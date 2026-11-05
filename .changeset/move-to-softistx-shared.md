---
'@softistx/shared': minor
---

The package moved from `@nxgt/shared` (npm) to `@softistx/shared` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared` with `@softistx/shared` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```
 `@nxgt/shared` gets no new version.

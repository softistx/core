---
'@softistx/security': minor
---

The package moved from `@nxgt/security` (npm) to `@softistx/security` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/security` with `@softistx/security` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```
 `@nxgt/security` gets no new version.

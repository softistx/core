---
'@softistx/i18n': minor
---

The package moved from `@nxgt/i18n` (npm) to `@softistx/i18n` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/i18n` with `@softistx/i18n` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```
 `@nxgt/i18n` gets no new version.

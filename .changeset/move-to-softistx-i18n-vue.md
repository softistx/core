---
'@softistx/i18n-vue': minor
---

The package moved from `@nxgt/i18n-vue` (npm) to `@softistx/i18n-vue` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/i18n-vue` with `@softistx/i18n-vue` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```
 `@nxgt/i18n-vue` gets no new version.

---
'@softistx/dns': minor
---

The package moved from `@nxgt/dns` (npm) to `@softistx/dns` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/dns` with `@softistx/dns` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```
 `@nxgt/dns` gets no new version.

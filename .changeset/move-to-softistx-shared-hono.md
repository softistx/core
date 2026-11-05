---
'@softistx/shared-hono': minor
---

The package moved from `@nxgt/shared-hono` (npm) to `@softistx/shared-hono` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared-hono` with `@softistx/shared-hono` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```
 `@nxgt/shared-hono` gets no new version.

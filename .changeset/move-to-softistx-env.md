---
'@softistx/env': minor
---

The package moved from `@nxgt/env` (npm) to `@softistx/env` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/env` with `@softistx/env` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```
 `@nxgt/env` gets no new version.

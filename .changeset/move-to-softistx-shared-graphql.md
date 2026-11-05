---
'@softistx/shared-graphql': minor
---

The package moved from `@nxgt/shared-graphql` (npm) to `@softistx/shared-graphql` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/shared-graphql` with `@softistx/shared-graphql` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```
 `@nxgt/shared-graphql` gets no new version.

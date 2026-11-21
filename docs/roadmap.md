# Roadmap

A direction, not a commitment. The version a change shipped in is the only number here.

## Now

The softistx-dev effort: fewer plugins to enable, and one that keeps a session aligned with the conventions of the stack it works in.

- **nxgt-base merge** — one plugin carries economy, crew, autonomy, workflow and issues, with their old names kept as aliases that pull it in, so existing installs keep working. [#448](https://github.com/softistx/nxgt-core/issues/448)
- **Plugins move to softistx/plugins** — the generic plugins (nxgt-base and its aliases, nxgt-review, nxgt-docs, nxgt-ui-docs, nxgt-package, nxgt-monorepo, nxgt-compose) now live in [softistx/plugins](https://github.com/softistx/plugins), the one marketplace. This catalogue keeps `git-subdir` entries pointing there, so existing `@nxgt-core` installs resolve until they migrate. [softistx/plugins#247](https://github.com/softistx/plugins/issues/247)
- **nxgt-docs absorbs nxgt-ui-docs** — the UI documentation skills and agents come with `nxgt-docs`; `nxgt-ui-docs` stays as an alias. [#449](https://github.com/softistx/nxgt-core/issues/449)
- **nxgt-package absorbs nxgt-monorepo** — the monorepo skills and agents come with `nxgt-package`; `nxgt-monorepo` stays as an alias. [#450](https://github.com/softistx/nxgt-core/issues/450)
- **plugin-aligner and rules-auditor** — agents that find where a plugin or a rules file has drifted from the conventions and propose the fix. They ask first and never apply a change without the owner's answer; an unanswered proposal is queued, not applied. [#451](https://github.com/softistx/nxgt-core/issues/451)
- **Conventions review in code-reviewer** — the code reviewer detects the repository's stack and chains that stack's conventions reviewer, and reports a blocking finding when the conventions were not loaded. [#452](https://github.com/softistx/nxgt-core/issues/452)

## Next

## Later

- **Remove the plugin aliases** — once installs have moved to `nxgt-base`, `nxgt-docs` and `nxgt-package`, the empty alias plugins are dropped.

## Not planned

## Shipped

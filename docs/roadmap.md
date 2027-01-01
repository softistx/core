# Roadmap

A direction, not a commitment. The version a change shipped in is the only number here.

## Now

- **`@softistx/dedupe`** — find the records an application holds twice (matching, dismissed pairs), merge them with a dry run by default, and undo a merge ([#514](https://github.com/softistx/core/issues/514)).

## Next

## Later

- **Remove the plugin aliases** — once installs have moved to `nxgt-base`, `nxgt-docs` and `nxgt-package`, the empty alias plugins are dropped.

## Not planned

## Shipped

- **The plugins left this repository** — the softistx-dev effort landed in [softistx/plugins](https://github.com/softistx/plugins), the one marketplace: one `base` plugin carries economy, crew, autonomy, workflow and issues, and the old `nxgt-*` names are aliases that pull it in. This repository's `.claude-plugin/marketplace.json` only keeps `git-subdir` entries for existing installs.

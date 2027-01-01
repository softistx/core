# CI

## CI runs on the runner `CI_RUNNER_LIBS` names

Every job has `runs-on: ${{ fromJSON(vars.CI_RUNNER_LIBS || '"ubuntu-latest"') }}`.
The org variable may name a self-hosted runner (a JSON array of labels); it
falls back to `ubuntu-latest`. Never write a fixed `ubuntu-latest` or
`self-hosted` in `runs-on`. The runner is shared, so the setup action installs
Node 24 and Bun itself and no job uses a `services:` container on a fixed port.

The consequence for `verify:artifacts`: the runner has no sibling
`../stx-sdk` checkout, so the subpaths importing it are reported **skipped**
rather than failed. A different error from those same subpaths still fails.

**CI lints with the Biome `bun.lock` resolved**: `bunx biome ci`, the version
`bun run check` runs locally, and the one `biome.json`'s `$schema` names. Not
`biomejs/setup-biome` with `latest`, which linted CI with a newer Biome than
anyone ran locally. Raising Biome is a lock bump that moves the `$schema` with
it.

**Every job has a `timeout-minutes`**, sized from the 60 runs of each measured
up to 2026-09-27: 8 for CI, whose job took 1 to 2¼ minutes, 20 for the release
(it installs and opens the Version PR, nothing else) and 60 for `publish.yml`
(it builds, checks the artifacts and publishes; generous, since a publish
killed half-way is worse than one waited on). Past it a run is hung, and the six-hour default holds
the runner for nothing. The weekly `nxgt versions` job, which only asks the
registry and `gh`, has 5, as nxgt-janus's does. `ci.yml` has nxgt-janus's
`concurrency` group: a pull
request's new push cancels its run in progress, and a push to `develop`, were
CI ever to run on one, never would. The release keeps its own group, which
never cancels a run under way.

## CI's "Newest peers" job tests the other end of every peer range

The CI job runs the lockfile: the version each peer resolved to at the last
install, older as the lock ages. `scripts/newest-peers.ts`, nxgt-data's copy
(softistx/nxgt-data, after alxia's), rewrites every manifest that installs a
peer to the newest end of its range: the last alternative of an `a || b`
range, else the range itself. The job then deletes `bun.lock`, installs,
builds, typechecks, tests (the MongoDB replica set included) and verifies the
artifacts. One range is written everywhere, so there is one version in the
tree. Today that is `stx-sdk` `>=1.1.0` (locked at 1.2.0, npm latest 3.0.0),
`nuxt` `^4.0.0`, `vue`, `graphql` `^17.0.0` and `typescript` `^7.0.0`. The
job runs green against all of them: 3.0.0 dropped `./ory`, `./kratos`,
`./keto` and `./hydra`, and nothing here imports them. Under TypeScript 7
`@softistx/i18n-vue`'s template checks fall back to `tsc`, and shared-openapi's
codegen suite runs its TS 7 branch, where the helpers refuse with the fix;
see "`typescript` is a peer, 6 or 7, widened together"
in `docs/agents/typescript.md`.

Run the script on a throwaway checkout, never commit what it writes.

**When it is red.** An upstream release can turn it red with no change here,
which is its job: it is not a required check. Read the failing step. A peer
range that no longer holds is narrowed (`<3`, say) or the code is fixed, as a
package change with a changeset. The script itself fails when a peer is
installed by nobody, or when two packages' ranges disagree.

**The one departure from nxgt-data's copy.** `UNINSTALLED` in the script
(and its spec) names three peers the job never raises: `@hey-api/openapi-ts`
and `openapi-typescript`, the optional peers `@softistx/shared-openapi`'s templates
are run with, installed at their floor as its devDependencies only so its types
compile (no spec runs them), and `@softistx/i18n-vue`'s optional `vite`, which no
workspace installs. Any other peer nobody installs still fails the script.
Without the list the script fails at once on `vite`. The job also keeps its own
`timeout-minutes` of 8, as CI's.

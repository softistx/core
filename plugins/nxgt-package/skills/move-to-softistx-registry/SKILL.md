---
name: move-to-softistx-registry
description: >-
  HISTORY (the GitHub Packages move; since 2026-11-14 the primary is
  npm.softistx.com, see nxgt-core's scripts/publish.ts).   Move a library repository from public npm (`@nxgt/*`, `@alxia/*`, `@bumail/*`)
  to the private `@softistx` scope on GitHub Packages: CI runner variable,
  rename, bunfig registry, release job, private repository, publish, `npm
  deprecate` of the old names, then the consumers. Use when a repository is
  next in the @softistx move, when a consumer must bump to a moved package, or
  when an install answers 401/404 on npm.pkg.github.com.
---

# Skill: Move a library repository to the private @softistx registry

> Since 2026-11-14 the primary registry is `https://npm.softistx.com` (`NPM_REGISTRY_TOKEN` to read, `NPM_REGISTRY_PUBLISH_TOKEN` to publish), with GitHub Packages as a second target for 30 days. The GitHub Packages steps below describe the original move; nxgt-core's `scripts/publish.ts` and `bunfig.toml` show the current setup.

Measured on the first repository moved (nxgt-janus, 13 packages, 2026-11-04).
Do the steps **in order**: a repository goes private only after its CI no
longer depends on hosted minutes, and the old names are deprecated only after
the new ones are published.

## 1. CI picks its runner from an org variable

Every job of every workflow (`ci.yml`, `release.yml`, any other workflow):

```yaml
runs-on: ${{ fromJSON(vars.CI_RUNNER_LIBS || '"ubuntu-latest"') }}
```

- Libraries read `CI_RUNNER_LIBS`; full-stack apps and material read
  `CI_RUNNER_APPS` (the dp runners). Unset means GitHub-hosted `ubuntu-latest`.
- The value is JSON, quotes included: `"ubuntu-latest"` or
  `["self-hosted","Linux","X64","vps"]`. A bare `ubuntu-latest` fails the run.
- A job needs nothing from the runner: it starts its own services
  (`docker run` in a composite action, a `docker rm -f` step with
  `if: always()`) and installs its own Node (`actions/setup-node@v4`, `24`).
- Merge this alone and wait for green before step 2.

## 2. Rename and point at GitHub Packages

Rename (the version line continues, no reset to 0.1.0):

| from | to |
| --- | --- |
| `@nxgt/x` | `@softistx/x` |
| `@alxia/x` | `@softistx/alxia-x` |
| `@bumail/x` | `@softistx/bumail-x` |
| `@nxgt/material*` | `@softistx/material*` (name kept, not `ui`) |

Without the `alxia-` / `bumail-` prefix seven names collide (di, janus,
telemetry, redis, zod, env, i18n). Replace names in package.json files, imports,
docs, `.changeset/config.json`, scripts. Rename only packages this repository
owns; a peer still on npm (`@nxgt/mongo`, ...) keeps its name until its own
repository moves.

Each package:

```json
"publishConfig": {
  "registry": "https://npm.pkg.github.com",
  "access": "restricted"
},
"repository": {
  "type": "git",
  "url": "git+https://github.com/softistx/<repo>.git",
  "directory": "packages/<dir>"
}
```

GitHub Packages links a package to its repository through `repository`; set
`"access": "restricted"` in `.changeset/config.json` too. Guard it:
`verify:artifacts` runs `accessProblems(manifest)` (nxgt-janus
`scripts/artifacts/manifest.ts`) and fails a package whose `publishConfig` is
not exactly that pair.

Registry mapping, in `bunfig.toml`, **never `.npmrc`** (an unset variable in an
`.npmrc` sends an empty token, a 401):

```toml
[install.scopes]
"@softistx" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_TOKEN" }
```

Release job: the job's own token with `packages: write`; `bun publish` reads
the bunfig entry, so no npmrc step and no `NPM_TOKEN` / `npm` environment:

```yaml
permissions:
  contents: write
  pull-requests: write
  packages: write
# ...
- uses: changesets/action@v2
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
  env:
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

`scripts/publish.ts` asks the registry whether a version exists before
publishing. GitHub Packages answers 404 for "never published" and 401 or 403 for
a token problem; only the 404 means "publish". Treat 401/403 as an error, never
as "not published":

```ts
const res = await fetch(`https://npm.pkg.github.com/${name.replace('/', '%2F')}`, {
	headers: { authorization: `Bearer ${process.env['GITHUB_TOKEN']}` },
});
if (res.status === 404) return false;
if (!res.ok) throw new Error(`${name}: GitHub Packages answered ${res.status}`);
```

One changeset, `minor` for every renamed package, with the version line kept
(`0.36.x` becomes `0.37.0`); `CHANGELOG.md` history stays untouched:

```md
---
'@softistx/<pkg>': minor
---

Renamed from its @nxgt/ name; published to GitHub Packages (private).
```

Scripts scoped to `@nxgt` (peer-floor, `newest-peers`, `check-nxgt-versions`)
skip `@softistx` silently: widen their scope filter, or the floor and
newest-peers jobs stop testing the moved packages and still pass. A script that
probes the registry (`verify:artifacts` installing or resolving packages) must
read `npm.pkg.github.com` with `$GITHUB_TOKEN` for `@softistx`.

## 3. Make the repository private

```sh
gh repo edit softistx/<repo> --visibility private --accept-visibility-change-consequences
gh api repos/softistx/<repo>/branches/develop/protection --jq '.required_status_checks.contexts'
```

The Team plan keeps branch protection on private repositories; confirm it is
still there, and restore it if not (required checks = the CI job names). Do it
before the first publish: a package published from a public repository can be
public.

## 4. Publish, check visibility, deprecate the old names

Merge the Version PR. For **each** package:

```sh
gh api orgs/softistx/packages/npm/<name> --jq .visibility   # must print: private
```

Then deprecate every old package on npm. This needs the owner's 2FA one-time
password, so the owner runs the loop himself; give him the commands:

```sh
for p in janus janus-hono janus-mongo; do
  npm deprecate "@nxgt/$p@*" "moved to @softistx/$p (private, GitHub Packages)" --otp=<OTP>
done
```

- `!` in the session has no tty: an interactive `read` fails and an empty
  variable becomes an empty secret. Never ask the owner to type a secret through
  `!`; he runs the loop in his own terminal.
- Nothing is published to the old names again.

## 5. Consumers

A consumer needs, in this order:

1. `bunfig.toml` with the same `[install.scopes]` entry; imports and ranges
   renamed (`^0.37.0`).
2. Every install step (and any step that runs `verify:artifacts`) gets a token
   that reads packages, at **job level**, because the install also runs inside
   composite actions:

   ```yaml
   jobs:
     ci:
       env:
         GITHUB_TOKEN: ${{ secrets.PACKAGES_TOKEN }}
   ```

   `PACKAGES_TOKEN` is an org secret (classic PAT, `read:packages`, visibility
   private repositories). On the Team plan it reaches private repositories. A
   **public** consumer is not covered: the owner sets the secret on that
   repository in the web UI (not through the session).
3. A consumer that is itself a library and publishes keeps the job
   `GITHUB_TOKEN` for `packages: write`, but its install and `verify:artifacts`
   use `PACKAGES_TOKEN`; the changesets action gets the job token explicitly
   through its `github-token` input, since `GITHUB_TOKEN` is now the PAT.
4. An app that installs inside `docker build` passes the token as a BuildKit
   secret, never as a build arg:

   ```dockerfile
   RUN --mount=type=secret,id=github_token \
       GITHUB_TOKEN="$(cat /run/secrets/github_token)" bun install --frozen-lockfile
   ```

   ```sh
   docker build --secret id=github_token,env=GITHUB_TOKEN ...
   ```

   Locally: `gh auth refresh -s read:packages,write:packages` then
   `export GITHUB_TOKEN=$(gh auth token)`.

Order: a library that **peers** a moved package releases first (its own rename
or range change is a breaking peer change; two ranges for one peer conflict at
install); apps bump after. Tell every consumer session **"bump to
@softistx/<pkg> X"**, with what to adapt. "Nothing to do" is never the answer.

## Traps

- **Org secrets do not reach private repositories on the Free plan** (an empty
  token, 401). Team does. Check the plan before blaming the workflow.
- **Hosted minutes are metered on private repositories** (about 9000 minutes
  used in four days against a 3000 quota). That is why step 1 comes first, and
  why the session flips `CI_RUNNER_LIBS` at 100 % usage.
- **A self-hosted runner can queue** for 25 minutes or more. It is the escalation
  of the variable, not the default.
- **An empty secret set through `!`** is stored as empty and reads as a 401
  later. Verify with a run, not with the settings page.
- **A 401 from `bun install`** is the token (unset, expired, no `read:packages`,
  or a fine-grained PAT, which cannot read packages); a **404** is the same
  refusal for a private package. Check them in that order.
- **Anonymous upstream issues** (`nxgt-issues`) assume a public repository; on a
  private one the flow needs the owner's adaptation, not a workaround.

## Done when

a moved repository's CI is green on the chosen runner, every package prints
`private`, the old names are deprecated, and every consumer has been told the
version to bump to.

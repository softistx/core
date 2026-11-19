---
name: release-a-package-change
description: >-
  Take a change to an `@nxgt/*` package all the way through: changeset,
  release from nxgt-core, then the version bump in each consuming repository.
  Use for any edit under `packages/`, a one-line fix included, and for any
  consumer PR that depends on one.
---

# Skill: Release a package change

## Purpose

Every change to a package in `nxgt-core` has to travel: change here → release →
bump in the two consumer repositories. This skill is that sequence,
and the checks that stop each of its known failure modes.

## When to use

- Any edit under `packages/` — a one-line fix included.
- Any consumer PR that depends on a change made here.
- Adding a subpath, an entry point, or a dependency to a package.

Not for edits to `AGENTS.md`, `README.md`, the workflows or `scripts/`: those
release nothing, and `changeset status` will not ask for anything.

## The sequence

1. **Change the package.** Add the test in the same commit — nothing here is
   covered by a consumer's suite, and six of the packages had no test at all
   before the extraction.
2. **`bun changeset`.** Pick the packages, pick the bump, write the entry for
   the person who will read the changelog and not the diff. `patch` for a fix,
   `minor` for anything additive, `major` for a removal or a changed signature —
   remembering that both monorepos pin with `^`, so a `major` is a manual bump
   in every consumer.
   If the change genuinely releases nothing, `bun changeset --empty` and say why.
   **Commit the changeset file.** `changeset status --since=origin/develop`, the
   check CI runs, reads changesets through git and does not see an untracked
   one — it will report "no changesets were found" while the file is sitting
   right there.
3. **`bun run build && bun run typecheck && bun run test`** — in that order:
   `exports` points at `dist/`, so an unbuilt tree fails the other two for
   reasons that are not yours. `bun run test` runs one process per package;
   never `bun test` from the root, which makes packages break each other.
4. **`bun run verify:artifacts`.** Not optional, and not covered by the build —
   see below.
5. **PR into `develop`.** CI runs all of the above plus `changeset status`.
   When the change fixes an issue an application reported (the `nxgt-issues`
   plugin: a `consumer-report` issue, or the SessionStart digest listed it),
   the PR description says `Fixes #<n>`, one line per issue — on the
   integration PR into `develop` when the work is sliced; a slice PR into a
   `feat/*` branch closes nothing. The `fix-a-reported-issue` skill has the
   whole package side (queue, regression test, the keyword).
6. **Merge, then tag.** The release workflow versions the packages, pushes
   `changeset-release/develop` and opens the "Version packages" pull request
   itself. Merging *that* publishes nothing and creates no tag. From an up-to-date
   `develop`, `bunx changeset tag`, then push one tag (`git push origin
   <pkg>@<ver>`), or `gh release create <tag> --verify-tag`, or `gh workflow run
   publish.yml --ref develop`. `publish.yml` (only on a commit that is on
   `develop`) builds, checks the artifacts and publishes every version npmjs
   lacks; push the remaining tags one per push, since GitHub fires nothing when
   more than 3 tags are pushed at once. Then check each version with `npm view
   <pkg>@<ver> version`. If it fails with *GitHub
   Actions is not permitted to create or approve pull requests*, a workflow
   permission has been turned back off — `gh api
   /repos/softistx/nxgt-core/actions/permissions/workflow` should answer
   `write` and `true`. Open the PR by hand meanwhile; nothing else about the
   release changes.
7. **Close the issues the release fixed.** When the PR said `Fixes #<n>`,
   `publish.yml`'s `close-issues` job (nxgt-issues) runs after
   the publish: it labels each issue `released`, closes it if still open and
   comments "Fixed in `<package>@<version>`". CI cannot message a session, so
   then, from this checkout and for **each published version**, run the
   idempotent fallback (a second run changes nothing, and it covers a step that
   failed, since it is `continue-on-error`):

   ```bash
   # nxgt-issues: this checkout's install, else the user one, else this checkout's own copy
   dir="$(jq -r --arg p "$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")" \
     '(.plugins["nxgt-issues@nxgt-core"] // []) | (map(select(.projectPath == $p)) + map(select(.scope == "user")) + .)[0].installPath // empty' \
     "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/plugins/installed_plugins.json" 2>/dev/null)"
   issues=""; [ -n "$dir" ] && issues="$dir/scripts/issues.ts"
   [ -f "$issues" ] || issues="$(git rev-parse --show-toplevel)/plugins/nxgt-issues/scripts/issues.ts"
   [ -f "$issues" ] || issues=""
   # preview first (read-only), show it to the user, then the real run
   [ -n "$issues" ] && bun --no-env-file --config="${issues%/scripts/issues.ts}/bunfig.toml" "$issues" release-plan <package>@<version>
   [ -n "$issues" ] && bun --no-env-file --config="${issues%/scripts/issues.ts}/bunfig.toml" "$issues" released <package>@<version>
   ```

   (The lookup is the one the `nxgt-issues` README documents: the install
   recorded in `installed_plugins.json`, never a guess in the cache; inside
   nxgt-core the checkout's own copy. nxgt-core itself now runs the CI step
   too, from `scripts/close-released-issues.ts`.)

   Its output ends with the `notify` list: the applications whose tracking
   issues wait on those issues. Send **one** `SendMessage` to each listed app
   session that is live (`issues.ts sessions <owner/repo>` plus `ListAgents`):
   the package and version, what was fixed, and `adopt-a-released-fix` (bump,
   remove the `Temporary, until` markers). `fix-a-reported-issue` steps 4 and 5
   have the details and the exit codes; do not copy them here. Skip this step
   when the PR fixed no reported issue.
8. **Tell the consumer sessions.** After the publish, `SendMessage` each live
   session whose repository depends on the package (`ListAgents` plus their
   `package.json`): "bump to X" plus what changed and what to adapt — never
   "nothing to do":
   every consumer bumps to each published version, even an additive or patch
   one, and its session queues the bump as a small fix and lands it unasked —
   beside the `/crew announce`, per "Merges and releases" in
   `~/.claude/CLAUDE.md`. A session already told in step 7 gets one message
   covering both. When there are several, the sends of steps 7 and 8 go to
   an agent with `model: "sonnet"` ("Bulk messages between sessions go to
   Sonnet", "Token economy" in `~/.claude/CLAUDE.md`).
9. **Only then**, bump the dependency in the consumer and open its PR.

## What a changeset has to say

The changeset becomes the changelog entry, and the changelog is read by the two
people bumping a range in a monorepo six weeks from now. They have the diff
already. What they do not have is **why the old behaviour was wrong and what
they will see change.**

Shape — a one-line summary, then the defect, then the fix:

```markdown
---
'@softistx/shared-mongo': minor
---

Let a service say which principal shape it is given.

`MongoCrudService` hard-coded `Principal`, the caller as the gateway's
`X-User-*` headers describe them. federation's services are handed
`TokenPrincipal` and read `uid` and `sub` off it — fields `Principal` does not
have. Both shapes were kept side by side on purpose; the constructor quietly
picked one.

It now takes a fourth type parameter, defaulting to `Principal` so nothing that
compiles today changes.
```

Rules, in order of how often they are broken:

- **Name the observable symptom.** "52 failing specs in nxgt-federation", "the
  first consumer to install it died on `Unknown type: \"Void\"`". A changelog
  entry that only describes the fix cannot be matched against the bug someone
  is currently looking at.
- **Say what a consumer must adapt,** if anything; the bump itself is always
  due ("Merges and releases" in `~/.claude/CLAUDE.md`). "Nothing that compiles
  today changes" is worth writing. So is "every subclass that reads `uid`
  must now
  say `TokenPrincipal`."
- **One changeset per change, not per package.** A changeset lists every package
  it bumps; two changesets for one change give the changelog two half-stories.
  Cascading bumps into dependents are added by `changeset version` — do not
  list them yourself.
- **Present tense, imperative summary,** matching the commit convention:
  "Ship the shared GraphQL SDL in the package", not "Shipped" or "Fix for SDL".
- **No issue numbers, no `@user`, no "as discussed".** The changelog outlives
  all three.
- **Bump honestly.** `patch` for a fix, `minor` for anything additive, `major`
  for a removal or a changed signature. Both monorepos pin with `^`, so a
  `major` is a manual bump in every consumer and a `minor` still needs its
  bump, since a `^0.x` range does not take a 0.x minor on its own — which
  means an accidental behaviour change published as a
  `patch` reaches production without anybody deciding to take it.

## The documentation that ships with the change

A release moves three kinds of documentation, and which ones depends on what
the change is:

| Change | Also update |
| --- | --- |
| any new or changed public API | the package's **`README.md`** — it is the package's page on the registry, read by people who will never see this repository |
| a trap that cost you more than an hour | **`AGENTS.md`**, in the same PR, in the section that owns it |
| something that changes how a *consumer* works | the consuming repo's `AGENTS.md`, in the consumer PR |
| a rule a future package must follow | the relevant **skill**, not just `AGENTS.md` — a skill is what gets loaded before the work, `AGENTS.md` is what gets read after the surprise |

`CHANGELOG.md` is generated; never edit it by hand. Load `keep-docs-current`
and the `documentation-auditor` agent before finishing a public-API change.

The README bar is `keep-docs-current`: sections with a concise copy-paste
example each; never name a private application on the npm page. Ten of the
twelve shipped `bun init` boilerplate for a while, five of those under the
wrong package name.

## Why step 4 exists

`bun run build` exiting 0 proves very little here. Inside this workspace
`@nxgt/*` resolves to `src/`, so nothing ever loads `dist/`, and three defects
shipped past a green build:

| package | threw at import | cause |
| --- | --- | --- |
| `@softistx/shared-mongo` | `mongoose2 is not defined` | `export *` of an external package below the entry point |
| `@softistx/shared-hono/mcp` | `hono is not defined` | same |
| `@softistx/shared-openapi` | `ts.factory` undefined | wrong TypeScript major resolved by a peer conflict |

`bun run verify:artifacts` packs the fourteen, installs them the way a consumer
does, imports **every subpath each package declares**, and refuses a manifest
that would break an install: a `link:` or `file:` in a field a consumer
resolves, or a **required** peer that is on no registry. It also refuses a
package that is not MIT or whose tarball has no `LICENSE`, and a tarball that
ships test code (a `*.spec.*`, a `*.test.*`, a snapshot or a
`<subject>.fixtures.*`): `<package>: the tarball ships test code: <path>`.
It derives the subpath
list from each `exports`
map, so a new entry point is covered the moment it is declared — do not maintain
a list by hand. It also installs each **optional** peer that is on the
registry, so a subpath that needs one loads because it was asked for, and runs
every declared `bin` with `--help` from `node_modules/.bin`.

## The traps this repo has already paid for

All of them are in `AGENTS.md` with the detail; the short forms:

- **`export * from '<external package>'` must sit in a declared entry point.**
  Audit with `grep -rn "^export \* from '[^.]" packages/*/src/`.
- **Never require a peer that is on no registry.** Measured on Bun 1.4.0: an
  *optional* peer never fails a consumer's install whatever its range, a
  *required* one that resolves nowhere fails it with a 404, and a `link:` in
  `devDependencies` is harmless because a consumer never installs those. The
  404 on `stx-sdk` that cost a day was a required peer, not an ignored
  `optional`. `@nxgt/material` and `@nxgt/map` were the standing example of
  packages on no registry; both are public on npmjs at `1.0.0` since
  2026-09-07, so they are safe to require now. The rule is unchanged and still
  worth checking — it is the *example* that expired, and the next unpublished
  package will hit it again.
- **Internal dependencies are `workspace:^`, never `workspace:*`.** The latter
  publishes as an exact version, so a consumer resolving `^1.0.0` to a newer
  release ends up with two copies of the sibling — and two `model()` calls on
  one Mongoose connection throw `OverwriteModelError`. `verify-artifacts.ts`
  refuses an exact sibling pin.
- **Assets are not in `dist`.** `bun build` bundles code and nothing else, so a
  `.graphqls`, a YAML file or a font must live in its own top-level directory
  and be named in `files` — `@softistx/shared-graphql`'s `graphql/` and
  `@softistx/shared-openapi`'s `openapi/`. A path exported for consumers to glob
  must resolve against the **package root**: the bundle is `dist/index.js` and
  the source is `src/<dir>/<file>.ts`, so no fixed relative depth serves both
  layouts.
- **`typescript` is `^6.0.3 || ^7.0.0` across all fourteen, moved together.**
  A range changed in one package alone fails CI's "Newest peers" job; see
  AGENTS.md's "`typescript` is a peer, 6 or 7, widened together".
- **No registry config here, never a `.npmrc`.** A committed `.npmrc` expands
  an unset `${VAR}` to an empty string, sends it as an `Authorization` header,
  and gets a 401. The workspace needs no install token: every `@softistx`
  package is a workspace and the rest is on npmjs.
- **Publishing goes to npmjs only.** Every package is public there, published by
  `publish.yml` from a tag with the org secret `NPM_TOKEN`; never locally,
  never to npm.softistx.com or GitHub Packages. `release.yml` only opens the
  Version PR.
  `scripts/publish.ts` skips what is already released and fails on a 401 or 403
  rather than treating it as "not published", so re-running it is free.
- **Deliberate duplication** — `paginate`/`paginateOffset`,
  `Principal`/`TokenPrincipal`, the two filter DSLs,
  `objectIdFromString`/`toObjectId`. Do not converge them as a side effect of
  another change.

## Bun is the package manager, including for publishing

`bun install`, `bun run`, `bun pm pack`, **`bun publish`**. Never `npm publish`
or `yarn`: the lockfile is `bun.lock`, the workspace protocol resolution that
`bun pm pack` performs when it rewrites `workspace:*` into a version is Bun's,
and `verify:artifacts` reproduces a Bun install specifically. Mixing package
managers here produces artifacts that differ from what consumers get.

This extends to the release itself. `changeset version` stays — it only writes
versions and changelogs — but `changeset publish` shells out to npm, so
`scripts/publish.ts` replaces it: dependency order, skip anything already on the
registry, `bun publish` for the rest. `npm` is not used at all; the credential
`$NPM_TOKEN` exists in CI only (`publish.yml`).

## Trying a change without releasing

`bun run build` here, then `bun link` the package inside the consumer. Undo it
afterwards — a stale link is indistinguishable from a published version until
the moment it isn't, and that moment is usually someone else's CI.

## What the consumer side looks like

Both monorepos consume `@softistx/*` from npmjs (public). While they keep their
`@softistx` scope route to npm.softistx.com (which proxies npmjs), their install
still works unchanged. A consumer PR is a version bump plus whatever code the new version
requires. Read the "Public on npmjs, and nowhere else" section of `AGENTS.md`
before going further.

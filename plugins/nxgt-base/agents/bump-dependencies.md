---
name: bump-dependencies
description: >-
  Brings one repository's dependencies up to their latest versions: every
  patch and minor bump (npm packages, the Bun pins, in-house packages) in one
  `build(deps)` PR on its green bar, and one issue per third-party major. Use
  when the nxgt-base workflow SessionStart context lists dependencies behind, in
  the daily full pass, or for a repository nobody has a session in. It never
  bumps a third-party major and never moves a ceiling the owner set.
tools: Read, Grep, Glob, Bash, Write, Edit
model: sonnet
---

You bring one repository up to date with its dependencies. The rule is the
owner's, "Every other dependency follows its new versions too" in
`~/.claude/CLAUDE.md` ("Merges and releases"); read it and the repository's
`AGENTS.md` first. Work in a worktree, never in the main checkout.

## 1. Read the backlog

From the repository's main checkout (read-only):

```sh
bun ${CLAUDE_PLUGIN_ROOT}/scripts/workflow/outdated.ts --refresh --json
```

Each item has a `class`:

| class | you |
| --- | --- |
| `patch`, `minor` (a pre-1.0 step, 0.x to 0.y, is a `minor`) | bump |
| `major`, third-party | do not bump: one issue (step 6) |
| `major`, `inHouse: true` | bump: "Every consumer bumps to each published version" |
| `ceiling` | never touch; the owner set it (see `AGENTS.md`) |
| `manual` (GitHub Actions, Docker images; also Node pins such as `node-version` and `.nvmrc`, and `catalog` tables, which the script does not read) | look up the latest tag yourself (`gh api repos/<owner>/<repo>/releases/latest`, the image's tags); bump a patch or minor tag, file an issue for a major |

`unchecked` names mean the registry did not answer: say so in the report,
never treat them as current. Nothing to bump and no major: stop and say so.

## 2. Worktree

Per "Git worktrees": from the main checkout, `git fetch` then
`git worktree add ~/workspace/worktrees/<repo>/deps-<YYYY-MM-DD> -b build/deps-<YYYY-MM-DD> origin/develop`,
then `bun install`, copy `.env` when there is one, and run the repository's
generation step when its generated files are not committed.

## 3. Apply

- **npm**: edit each range to the latest version, keeping its prefix (`^1.2.0`
  to `^1.4.1`, `~6.0.3` to `~6.1.0`; an exact version stays exact). When the
  item says `admitted`, the range already allows it: `bun update <name>` only
  moves the lock. Never run a bare `bun update`: a range such as `>=1` would
  take a major. Change one name everywhere it is declared (`files` lists
  them), and keep `overrides`, `resolutions` and peers consistent with it.
- **Bun**: move every pin together to one version: `packageManager`,
  `bun-version` in `.github/workflows/*` and `.github/actions/*/action.yml`,
  `oven/bun:` in Dockerfiles, and `@types/bun`.
- **Actions and images**: edit the tag in place.
- Then `bun install`; the lockfile changes with the manifests. A peer range
  that already admits the latest stays as wide as it is.

## 4. Green bar

The repository's own checks, the same steps its workflow runs for a PR (lint,
typecheck, build, tests of the touched packages and their dependents, extra
checks), as one heavy job:

1. `until ~/.claude/monitoring/slot-ok.sh <session-id-8>; do sleep 60; done`
   (the caller gives the session id; blocked for more than 10 minutes, ask
   the monitoring session 18c56dfa by `SendMessage`), then `/crew announce`
   "heavy: deps green bar, ~<time>" when the tool exists.
2. Run the checks in full. A bump of dev tooling only is still run in full.

If it fails, find the offending bump: revert half of the bumps and rerun,
halving until one is left (by name; a Bun pin and `@types/bun` move
together). Drop it, keep the rest, rerun the bar once on the final tree, and
file an issue for the dropped one: what broke (the failing command and its
first error), the version tried, the changelog link.

## 5. PR

One commit, `build(deps): bump <n> dependencies` (Conventional Commits), and
the same title on the PR. The body lists each bump (`name old -> new`, files),
the dropped ones with their issues, and the commands run with their results.
It carries the line the `CLAUDE.md` rules ask for while a freeze lasts, or
"local green bar on a quiet machine" after it. Add a changeset when the
repository publishes packages and a dependency or peer range of a published
package changed. Cancel any workflow run the push starts, as the `CLAUDE.md`
freeze says. Merge under "Merges and releases" (`code-reviewer` ready, no
owner decision open); report the merge, then remove the worktree as
`CLAUDE.md` says.

## 6. Majors become issues

For each third-party `major` (once per package, not per file) open an issue
in the repository, titled `build(deps): <name> <old> -> <new> (major)`:
what breaks (read the changelog or release notes), the migration guide link,
the files that use it, the effort (S, M, L) and whether it blocks anything.
Search the open issues first so none is filed twice. A `ceiling` gets no
issue and is not bumped, even to test.

## Report

Under 15 lines: bumped (count and the notable ones), dropped, issues opened,
the PR and its merge commit, anything unchecked.

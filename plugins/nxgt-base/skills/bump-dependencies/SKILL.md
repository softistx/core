---
name: bump-dependencies
description: >-
  Keep a repository's dependencies, Bun pins and Docker images on their latest
  versions: detect what is behind, bump patch and minor in one `build(deps)`
  PR, and turn each third-party major into an issue. Use when the
  nxgt-base workflow SessionStart context lists dependencies behind, in the daily
  full pass, when asked what is outdated, or for a repository no session works
  in. Not for an in-house package fix (the issues part) nor for a major upgrade
  itself, which is planned work.
---

# Skill: Bump dependencies

The owner's rule, "Every other dependency follows its new versions too" in
`~/.claude/CLAUDE.md`, makes this routine. Detection is a script; the work is
the `bump-dependencies` agent.

## When

- **SessionStart.** The hook adds a "dependencies behind" context. Start the
  agent unless the session is in the middle of a task; then queue it as a
  small fix after that task.
- **The daily full pass.** Run the script first
  (`bun ${CLAUDE_PLUGIN_ROOT}/scripts/workflow/outdated.ts --refresh`); anything behind
  goes to the agent in the same pass.
- **A repository with no session.** A volunteer session takes one repository
  at a time, announced on `/crew`, and runs the agent there.
- Asked what is outdated: run the script and answer from its output.

## How

1. `bun ${CLAUDE_PLUGIN_ROOT}/scripts/workflow/outdated.ts` (`--json` for the agent,
   `--quiet` for nothing unless behind, `--refresh` to skip the 24 h cache).
2. Delegate to the `bump-dependencies` agent (`model: "sonnet"`), one agent
   per repository. It makes the worktree, applies, runs the green bar through
   the slot gate, opens the PR and files the issues.
3. Report the merge as any other task boundary.

## What the classes mean

| class | action |
| --- | --- |
| `patch`, `minor` | bumped without asking, all in one PR |
| `major` (third party) | an issue, planned like any effort, never bumped on the spot |
| `major` in-house (`@nxgt/*`, `@alxia/*`, `@softistx/*`) | bumped: "Every consumer bumps" |
| `ceiling` | the owner's documented upper bound (`graphql <1`); never moved |
| `manual` | GitHub Actions and Docker image tags the script lists but does not look up |

A pre-1.0 minor step (0.x to 0.y) is a `minor` and is bumped; 0.x to 1.0 is a
`major`. A range with an upper bound (`<1`) is a `ceiling`, never crossed.

## Traps

- The script never writes to the repository; it caches under
  `~/.cache/nxgt-outdated/<repo>.json` and drops the cache when a manifest or
  the lock changes.
- A registry that does not answer is `unchecked`, never "current".
- Packages npmjs does not serve (a private one) are listed as skipped.
- `NXGT_OUTDATED_DISABLE=1` silences the hook.

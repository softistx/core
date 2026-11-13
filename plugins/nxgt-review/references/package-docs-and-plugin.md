# Package docs and the repository plugin move with the code

Read when the diff changes a published package. Owner decision, 2026-11-13.

## The rule

A diff that changes a published package's **public surface** (an export, an
option, an error, a subpath, a peer, a shipped asset, a behaviour a consumer
sees) must update, in the same PR:

1. that package's `README.md` and its `docs/` (the guide page of the area,
   `troubleshooting.md` for an error);
2. when the repository has `plugins/<repository>/`:
   - `references/packages.md`, **regenerated** (never edited by hand), with the
     plugin's staleness spec green (run it, do not assume it);
   - the skill `use-<repository>`, wherever it names something that changed (a
     renamed export, a removed option, a new trap).

Each one missing is a finding that **blocks `ready: true`**. Evidence: the
files the diff touches against `git diff --name-only origin/develop...HEAD`,
and the output of the staleness spec.

## What a repository plugin is

One thin plugin per in-house package repository used by two or more apps, at
`plugins/<repository>/`: the skill `use-<repository>`, the generated
`references/packages.md`, the agent `<repository>-upgrade-assistant`. It
points at the README and `docs/` the packages ship; it does not restate them.

## Also flag

| Finding | Blocks `ready: true` |
| --- | --- |
| a plugin skill, agent or reference that copies API content (signatures, option tables, error lists) instead of pointing at the shipped README or `docs/` | yes |
| a `version` field in the repository plugin's `plugin.json` | yes |
| `references/packages.md` edited by hand, or out of step with the packages | yes |
| a repository used by two or more apps with no `plugins/<repository>/` | **no, advisory**: say it, and name the tracking issue when one exists (`gh issue list --search "plugin"`) |

This does not apply to the plugins of nxgt-core itself, which version
themselves under the repository's own `AGENTS.md`.

The documentation itself is audited by `documentation-auditor`; you check that
it moved, not that it is good.

# CLAUDE.md

This file exists so Claude Code picks up this repository's agent instructions.
It deliberately holds no guidance of its own.

## Read AGENTS.md first

**[AGENTS.md](./AGENTS.md) is the single source of truth.** Everything that applies to any coding agent
working here is there, or in the topic files of `docs/agents/` its table names: the layering and the no-cycles
rule, why declarations are the hard part of the build, the traps that have already cost time (star re-exports
below an entry point, requiring a peer that is on no registry, the `typescript` peer widened together, the
absent `.npmrc`), how releasing works, and the table of duplications that are deliberate and must not be
"cleaned up".

## Skills

**The plugins live in `softistx/plugins`** (marketplace `softistx-plugins`), the one marketplace of softistx: `nxgt-base`
(and its aliases), `nxgt-review`, `nxgt-docs`, `nxgt-ui-docs`, `nxgt-package`, `nxgt-monorepo` and `nxgt-compose` moved there from
this repository on 2026-11-20 with their history. This repository's `.claude-plugin/marketplace.json` is a transitional
catalogue of `git-subdir` entries pointing at them, so the `@nxgt-core` entries of existing settings keep resolving until
`/softistx-dev:setup` moves them to `@softistx-plugins`. This repository's own committed `.claude/settings.json` keeps its
`@nxgt-core` entries until that setup moves it too.

Change a plugin in `softistx/plugins`, never here. `code-reviewer`'s per-repository checks for this repository are
`plugins/nxgt-review/references/nxgt-core.md` there. A skill that is only about this repository stays in
`.claude/skills/<name>/SKILL.md`, which takes precedence over anything a plugin provides.

# CLAUDE.md

This file exists so Claude Code picks up this repository's agent instructions.
It deliberately holds no guidance of its own.

## Read AGENTS.md first

**[AGENTS.md](./AGENTS.md) is the single source of truth.** Everything that
applies to any coding agent working here lives there — the layering and the
no-cycles rule, why declarations are the hard part of the build, the traps that
have already cost time (star re-exports below an entry point, requiring a peer
that is on no registry, the `typescript` peer widened together, the absent `.npmrc`), how
releasing works, and the table of duplications that are deliberate and must not
be "cleaned up".

## Skills

**This repository is the marketplace.** The skills and agents the repositories share
live under `plugins/`, not in `.claude/skills/`, and every repository — this one
included — consumes them by enabling the plugin in its own committed
`.claude/settings.json`. Authored once, versioned once; nothing is copied.

| plugin | skills |
| --- | --- |
| `nxgt-package` | `create-a-package`, `release-a-package-change` (with the issues release steps of nxgt-base: `Fixes #n`, `issues.ts released`, notify the app sessions) |
| `ory-app` (moved to `softistx/plugins`, marketplace `softistx-plugins`; formerly `nxgt-ory-app` here) | `create-ory-native-rest-api`, `create-ory-native-graphql-api`, `create-ory-native-ui`, `admin-screen-pattern` — enable `ory-app@softistx-plugins` |
| `nxgt-docs` | `keep-docs-current`; agents `documentation-writer`, `troubleshooting-writer`, `roadmap-keeper`, `documentation-auditor` |
| `nxgt-ui-docs` | `document-a-component-library`; agents `component-docs-writer`, `ui-docs-auditor` — the twelve-category taxonomy, WebP previews and forms guide shared by `@nxgt/material` and `@nxgt/material-vue` |
| `nxgt-review` | `review-before-a-pr`; agent `code-reviewer`, with a `references/<repo>.md` per repository |
| `bun-api` (moved to `softistx/plugins`, marketplace `softistx-plugins`; formerly `nxgt-api` here) | `build-a-bun-hono-api`, `build-a-graphql-yoga-api`, `handle-a-file-upload` — enable `bun-api@softistx-plugins` |
| `nxgt-compose` | `compose-a-stack`, with a `references/<repo>.md` per repository |
| `product-repo` (moved to `softistx/plugins`, marketplace `softistx-plugins`; formerly `nxgt-product` here) | `lay-out-a-product-repository`, `extract-a-product-from-a-monorepo` — enable `product-repo@softistx-plugins` |
| `nxgt-monorepo` | `lay-out-a-library-monorepo` — the skeleton nxgt-data, nxgt-http, nxgt-telemetry and nxgt-janus share |
| `nxgt-base` | the one plugin every session runs with, in five parts under one `hooks.json` and one shared hook shell (each part keeps its opt-out). **economy**: a `SessionStart` hook that puts the token-economy rule in context and a `PreToolUse` hook on `Agent` that reminds the session to pass a `model` (`NXGT_ECONOMY_DISABLE=1`). **crew**: `crew`; agent `session-coordinator`; hooks that keep a registry of live sessions and block an edit to a file another session holds, or a checkout, reset or worktree removal where it works (`NXGT_CREW_DISABLE=1`). **autonomy**: `work-autonomously`, `plan-the-roadmap`; agents `work-queue-auditor`, `queue-refiller`, `improvement-scout`, `green-bar-verifier`, `unanswered-question-resolver`; a `SessionStart` hook that makes autonomy the default mode in a git repository (`NXGT_AUTONOMY_DISABLE=1`). **workflow**: `large-feature-branch-workflow`, `write-a-repo-script`, `bump-dependencies`; agent `bump-dependencies`; a `SessionStart` hook listing the dependencies, Bun pins and images behind their latest version (`NXGT_OUTDATED_DISABLE=1`). **issues**: `report-to-upstream`, `adopt-a-released-fix`, `fix-a-reported-issue`, `issues` (`/issues`); a `SessionStart` hook; the `issues.ts` CLI and the canonical `scripts/issues/release/close-released-issues.ts` each library repository copies. Its parts are documented under `plugins/nxgt-base/docs/`. `claude plugin install nxgt-base@nxgt-core --scope user` |
| `nxgt-economy`, `nxgt-crew`, `nxgt-autonomy`, `nxgt-workflow`, `nxgt-issues` | empty aliases (2.0.0): no hooks, skills or agents, only a dependency on `nxgt-base`, so an existing install or `enabledPlugins` entry keeps resolving. Skill and agent names moved to the `nxgt-base:` namespace (`nxgt-base:work-autonomously`, `nxgt-base:crew`, …). To be removed once no repository enables them |

Do not list them here by hand. Each `SKILL.md` carries its own `description` in
frontmatter, which is what decides when it fires, and `claude plugin details
<name>` prints the inventory and its token cost. A prose copy of that is a copy
that goes stale — which is the whole reason these moved.

Adding a skill that is genuinely only about this repository still means
`.claude/skills/<name>/SKILL.md`, which takes precedence over anything a plugin
provides. Adding one the other repositories should have means `plugins/`, a
`version` bump in that plugin's `.claude-plugin/plugin.json`, and — for a new
plugin — an entry in `.claude-plugin/marketplace.json`.

`code-reviewer` works the same way: `plugins/nxgt-review/references/<repo>.md`
holds what it checks in each repository, and `references/nxgt-core.md` is this
one's.

`large-feature-branch-workflow` carries a `references/<repo>.md` per repository
for what genuinely differs — the green bar, the sequencing, the access surface
a deep review must check. `references/nxgt-core.md` is this one's.

## Related repositories

the two consumer repositories consume every package here from npmjs (public).
They install `@softistx` from npmjs with no `bunfig.toml` scope entry and no
token. Their `AGENTS.md` files carry the import rule (`Types`, `ObjectId`, `Connection` come
from `@softistx/shared-mongo`, never from `mongoose`), which this split did not
change. Keep the three in step by hand.

`stx-sdk` is published to the public npm registry and is a required peer of
`@softistx/shared-hono` and `@softistx/shared-graphql`. `@nxgt/material` and
`@nxgt/map` are **not** published anywhere and are consumed through `link:`;
`@nxgt/material` in particular stays private for licence reasons — it vendors
Font Awesome Pro assets.

## Keeping it that way

Add new agent guidance to `AGENTS.md`, never here. This file should only ever
grow content that is genuinely Claude Code-specific — skills, slash commands,
hooks, or settings that would make no sense to a different agent.

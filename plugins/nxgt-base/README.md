# nxgt-base

The generic workflow plugin of nxgt-core: one plugin, five parts. One
`hooks/hooks.json`, one shared `scripts/lib/hook.ts`, one empty `bunfig.toml`.

| part | what | docs | opt-out |
| --- | --- | --- | --- |
| economy | model choice and delegation reminders | [docs/economy.md](docs/economy.md) | `NXGT_ECONOMY_DISABLE=1` |
| crew | live sessions registry, guard, `/crew` | [docs/crew.md](docs/crew.md) | `NXGT_CREW_DISABLE=1` |
| autonomy | autonomous mode, queue agents, roadmap planning | [docs/autonomy.md](docs/autonomy.md) | `NXGT_AUTONOMY_DISABLE=1` |
| workflow | integration branches, dependency bumps | [docs/workflow.md](docs/workflow.md) | `NXGT_OUTDATED_DISABLE=1` |
| issues | upstream issues, `/issues`, releases | [docs/issues.md](docs/issues.md), [internals](docs/issues-internals.md) | `NXGT_ISSUES_DISABLE=1` |

Install: `claude plugin install nxgt-base@nxgt-core --scope user`.

Skills and agents are namespaced `nxgt-base:` (for example
`nxgt-base:work-autonomously`). `nxgt-economy`, `nxgt-crew`, `nxgt-autonomy`,
`nxgt-workflow` and `nxgt-issues` are empty aliases that depend on this plugin.

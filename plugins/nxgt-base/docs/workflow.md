# nxgt-base: workflow part

How an effort is split into branches, how repository automation is written,
and how dependencies are kept current across the nxgt repositories.

Install: `/plugin install nxgt-base --marketplace softistx/nxgt-core`.

| piece | what |
| --- | --- |
| skill `large-feature-branch-workflow` | slices, an integration branch, one PR into `develop` |
| skill `write-a-repo-script` | repository automation as a Bun TypeScript file, not a `.sh` |
| skill `bump-dependencies` | when to run the agent below |
| agent `bump-dependencies` | one `build(deps)` PR per repository for every patch and minor bump; an issue per third-party major; ceilings never moved |
| script `scripts/workflow/outdated.ts` | read-only: what is behind its npm `latest`, the Bun pins, the Action and Docker tags to check by hand. `--json`, `--quiet`, `--refresh`, `--timeout <ms>`; cached 24 h in `~/.cache/nxgt-outdated/<repo>.json` |
| hook `SessionStart` | runs the script from the cache and adds a short context when something is behind; silent otherwise, never fails the session; `NXGT_OUTDATED_DISABLE=1` turns it off |

The rule is "Every other dependency follows its new versions too" in
`~/.claude/CLAUDE.md`.

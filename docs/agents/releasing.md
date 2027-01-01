# Releasing

## The release PR opens itself — since 2026-09-06

`changesets/action` versions the packages, pushes `changeset-release/develop`
and opens the "Version packages" pull request. Merging *that* publishes nothing
and creates no tag; a tag pushed afterwards does ("Public on npmjs" in `docs/agents/publishing.md`). Nobody has to open it.

It used to fail there:

```
HttpError: GitHub Actions is not permitted to create or approve pull requests.
```

Two switches carry that message, both named *Settings → Actions → General →
Workflow permissions*, and both had to be turned on — the **organisation** one
on `softistx`, and the **repository** one on `softistx/core`. Each needs *Read and
write permissions* as well as the *"Allow GitHub Actions to create and approve
pull requests"* checkbox: the action pushes the branch before it opens the PR,
so the checkbox alone is not enough.

If the error comes back, read the repository's state rather than guessing which
of the two moved:

```bash
gh api /repos/softistx/core/actions/permissions/workflow
# {"default_workflow_permissions":"write","can_approve_pull_request_reviews":true}
```

Note the organisation setting does **not** propagate: `nxgt-material`,
`nxgt-map` and `stx-sdk` are still `read`/`false`, so the day one of them starts
releasing, its own switch has to be turned on too.

CI skips the changeset check on `changeset-release/develop`, since that is the
branch that consumes them.

**An empty changeset will not test any of this.** `changesets/action` logs
`All changesets are empty; not creating PR` and stops before it versions,
pushes or opens anything — so the step that used to fail is never reached. The
only test is a real release.

## The issues a release fixed are closed by a job of `publish.yml`

After `publish`, the `close-issues` job of `.github/workflows/publish.yml` runs
`scripts/close-released-issues.ts --published "$PUBLISHED"` at the tagged sha
(`fetch-depth: 0`): it comments on, labels `released` and closes the issues the
published versions fix (the issues part of nxgt-base). `PUBLISHED` is the job output
`published-packages`, which `scripts/publish.ts` writes to `$GITHUB_OUTPUT`;
the job is skipped when nothing was published. It is a job of its own so that
`issues: write` reaches it alone (`contents: read` + `pull-requests: read` (the
script runs `gh pr view` and `gh pr list`; a job-level block leaves unlisted
scopes at none) + `issues: write`), not the job that holds `NPM_TOKEN`. `if:
${{ !cancelled() && needs.publish.outputs.published == 'true' }}` runs it even
when the publish failed after publishing some versions; the job is
`continue-on-error`, because the packages are on npmjs by then and a failure
here must not turn the publish red. Redo it by re-running that job of the publish run
(`gh run rerun <run-id> --job <job-id>`; idempotent).

## Releasing, and what it means for a consumer

Changesets, independent versions. `bun changeset` describes a change; merging to
`develop` opens a "Version packages" PR; merging that PR publishes nothing: a tag does, through `publish.yml`, to npmjs
(public).

CI enforces two things a green build does not:

- **`bun run changeset:status`** — a change under `packages/` without a
  changeset is a change that never reaches a consumer, because the release
  workflow has nothing to version. Use `bun changeset --empty` when that is
  genuinely intended, and say why.
- **`bun run verify:artifacts`** — packs every package, installs them the way a
  consumer does, imports every subpath each package declares, and rejects a
  manifest that would break an install — a `link:` or `file:` in a field a
  consumer resolves, or a **required** peer that is on no registry — and a
  package that is not MIT or ships no `LICENSE`, or a tarball that ships
  test code or holds nothing under one of its `files` entries, or a scoped
  package whose `publishConfig` is not `{ registry: "https://registry.npmjs.org",
  access: "public" }` (`bun publish` never reads the changeset config's
  `access`). Once the tarballs are installed it also reads every
  built import, the `.js` through Bun's own scanner and the `.d.ts` through
  `declarations.ts` (a declaration file's imports are type-only, which Bun's
  scanner drops), and fails one naming a package the manifest does not
  declare in `dependencies`, `peerDependencies` or `optionalDependencies`
  (`<package>: dist/<file> imports "<specifier>"`): the install holds every
  sibling side by side, so an undeclared import loads there and fails for a
  consumer. Only literal specifiers are read, and a bin's `#!` line is skipped
  first, since Bun's scanner refuses it. Its first run here found two, both in
  `@softistx/shared-mongo`'s declarations: `import("mongodb")`, inferred for
  `AUDIT_CHANGE_STREAM`, and `hono/utils/http-status`, for `requireById`'s
  `errorProps` (now `StatusCode` from `@softistx/shared-exceptions`). It reads the
  subpath list from each `exports` map, so a new entry point is covered as
  soon as it is declared.
  `changeset:publish` runs it too, so a broken artifact cannot be published.

Publishing goes through **`bun publish`**, never `npm publish` — Bun is the
package manager for this repo, and `bun pm pack` is what rewrites `workspace:*`
into a real version. The credential is `$NPM_TOKEN`, read by the throwaway
bunfig `scripts/publish.ts` writes; nothing goes to `~/.npmrc`.

The full sequence, and the reasoning behind each step, is the
`release-a-package-change` skill.

**A fix in a package is a release before it is a consumer PR.** This is the
constraint the split introduced, and it is the same one `nxgt-ory` introduced
for Keto namespaces: nothing in the consumer monorepo or `nxgt-federation` compiles
against an unpublished change, and nothing warns you. Sequence it as: change
here → release → bump the dependency in the consumer.

To try a change without releasing, `bun run build` here and `bun link` the
package in the consumer. Remember to undo it — a stale link is indistinguishable
from a published version until it isn't.

## Every package is MIT, and ships its own `LICENSE`

The root `LICENSE` is MIT, and each `packages/*/` holds a copy, named in
`files`: npm ships only the `LICENSE` in the package's own directory, never
the root's. A new package copies it and declares `"license": "MIT"`. Change
the copies together. `@nxgt/material` is the exception the licence is about,
and it is not a package of this repository.

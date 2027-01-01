# Publishing to npmjs

## No install token: every package is on npmjs

There is no install token to set here: every `@softistx/*`
package is a workspace of this repository, and every third-party one
(`@nxgt/ory-sdk`, `stx-sdk`, ...) is on npmjs. The packages are **public on
npmjs** (owner, 2026-11-19) and published there only, never to
npm.softistx.com nor GitHub Packages. Apps install `@softistx` from npmjs
with no `bunfig.toml` scope entry and no token. The root `bunfig.toml` maps
`@softistx` to npmjs with `$NPM_SOFTISTX_READ_TOKEN`, which Bun omits when unset.

Publishing runs in CI only: `.github/workflows/publish.yml`, with the org
secret `NPM_TOKEN`. `scripts/publish.ts` (with `scripts/publish/`) packs each
package once, skips a version npmjs already has, and publishes through a
throwaway bunfig that reads `$NPM_TOKEN` (nothing on disk, nothing in
`~/.npmrc`). A `.npmrc` would be wrong here too: an unset `${VAR}` expands to
an **empty** token, sent as an `Authorization` header and answered with a 401.
Do not introduce one.

A transient npmjs failure ("Failed to save packument", a 5xx or 429 status, a
dropped or refused connection) is retried: 3 attempts in all, waits of 10 s
and 30 s (`scripts/publish/retry.ts`). The registry is asked again before each
retry and once after the last attempt, so a publish that landed counts as
published. A 401, 403, 404 or 409 is never retried.

## Publishing needs a granular access token, and you cannot tell by looking

npm no longer accepts a classic token for publishing, whatever the account's
2FA setting. The failure is explicit:

```
403 Forbidden — Two-factor authentication or granular access token with
bypass 2fa enabled is required to publish packages.
```

The token is the org secret `NPM_TOKEN`, an automation or granular token that
bypasses two-factor. (The notes below are the history of that setup.)

**There is no read-only probe that classifies a token.** An earlier version of
`AGENTS.md` claimed `GET /-/npm/v1/tokens` answers `200` for a classic token and
`401` for a granular one. It does not: the granular token that published the
twelve answers `200` there and returns its username from `/-/whoami`, exactly
like a classic one. That table sent two diagnoses down the wrong path, and it
is gone. Both token types are 40 characters starting `npm_`, and the only
statement those endpoints support is a negative one:

| observation | what it actually means |
| --- | --- |
| `401` on `/-/whoami` | the token is dead — revoked, expired, or not a token at all |
| `200` with a username | the token authenticates. Nothing more. Not its type, not what it may write |

So **the only test for "can this token publish" is a publish.** `bun publish
--dry-run` does not authenticate, so it proves nothing here. Run
`scripts/publish.ts`: it skips anything already on the registry, so it is safe
to re-run, and it names the two failures that mean something:

- `403 … two-factor authentication or granular access token` — the token is
  classic. Generate a granular one.
- `404 … does not exist in this registry` — the token is granular but has no
  write permission on that name. Fix the scope selection, below.

**When creating the granular token, select the *scope*, not packages.** Under
*Packages and scopes* → *Read and write*, choosing "only select packages" and
searching for `@softistx/…` finds nothing on a first release — none are published
yet — so the token is issued covering zero packages, and every publish 404s in
a way that reads like a missing package. Pick **All packages**, or add the
`@softistx` **scope** entry.

**Check which token you are actually sending.** `~/.npmrc` and `$NPM_TOKEN` can
hold different values, one of them stale, and the publish path reads the
environment through the throwaway bunfig `scripts/publish.ts` writes. Compare them by hash before concluding
anything about permissions — never by printing them:

```sh
printf %s "$NPM_TOKEN" | sha256sum | cut -c1-12
```

An hour went into "the token has no scope" when the truth was that the two
files disagreed and the dead one was being read. Note also that a `.npmrc`
written as `_authToken=$NPM_TOKEN` is expanded by **Bun** but not by **npm**,
which needs `${NPM_TOKEN}` — so the same file can work for `bun publish` and
401 for every `npm` command.

## `bun publish`, not `changeset publish`

`changeset version` does the versioning and the changelogs — pure bookkeeping,
it touches no registry, and it stays. But `changeset publish` shells out to
**npm**, which would publish with a different package manager than the one
everything here is built and verified against.

So `scripts/publish.ts` does it: dependency order, skips any version already on
the registry, and `bun publish` for the rest. In CI it writes `published` and
`published-packages` (JSON `[{name,version}]`) to `$GITHUB_OUTPUT`, which
`publish.yml`'s `close-issues` job reads; the `$CHANGESETS_OUTPUT` NDJSON
events and the local git tag it can still write are kept for a manual run only,
since no workflow runs `changesets/action` to publish any more.

## Public on npmjs, and nowhere else

Since 2026-11-19 (owner) every `@softistx` package is public on
registry.npmjs.org, `publishConfig` `{ registry: "https://registry.npmjs.org",
access: "public" }`, published by `publish.yml` with the org secret
`NPM_TOKEN`, and never to npm.softistx.com, GitHub Packages or two registries
(dual publishing gave one version different bytes per registry). Before that
they were private, on npm.softistx.com (2026-11-14) and GitHub Packages
(2026-11-05); earlier still `@nxgt/*` on npmjs, names that get no new version.
`verify-artifacts` refuses a package whose `publishConfig` is anything else, or
that is `private: true`.

**The release order**: `release.yml` only opens the Version PR and publishes
nothing; merging it publishes nothing either, a tag does.

1. Merge the Version PR into `develop` (while workflows are off,
   `bunx changeset version` locally, on a branch off an up-to-date `develop`).
2. From an up-to-date `develop`, `bunx changeset tag`, then start one run:
   push one tag (`git push origin <pkg>@<ver>`), or `gh release create <tag>
   --verify-tag`, or `gh workflow run publish.yml --ref develop`. One run
   publishes every version npmjs lacks; push the remaining tags one per push,
   since GitHub fires no push event at all when more than 3 tags are pushed at
   once.
3. Each pushed tag (`v*`, `**@*`), a published release or a
   `workflow_dispatch` starts `publish.yml`, which first refuses a commit that
   is not on `develop` (`git merge-base --is-ancestor` against `origin/develop`),
   then it builds, runs
   `verify:artifacts`, then `scripts/publish.ts`. Several tags of one commit
   share the sha concurrency group, and a version already on npmjs is skipped,
   so a rerun does nothing. npm's E409 "previously staged" answer is a skip.
4. Check each version on npmjs (`npm view <pkg>@<ver> version`).

There is no npm token on a laptop: never try a local publish. Before a
package's first public publish, `npm pack --dry-run` must show no secret, no
private app name and no licensed asset.

---
name: report-to-upstream
description: >-
  File an anonymous, deduplicated issue on one of the owner's packages
  (@nxgt/*, @alxia/*, or any package whose repository belongs to softistx or
  SteveGT96) and keep a private tracking issue in the application. Use when a
  session hits a bug in such a package, a missing feature it would otherwise
  work around, a wrong or missing doc, or a dependency of the package behind
  its latest release. A bug in one of the configured owners' packages is filed
  through the issues part of nxgt-base, never worked around silently.
allowed-tools:
  - Bash(bun --no-env-file --config=${CLAUDE_PLUGIN_ROOT}/bunfig.toml ${CLAUDE_PLUGIN_ROOT}/scripts/issues/issues.ts resolve)
  - Bash(bun --no-env-file --config=${CLAUDE_PLUGIN_ROOT}/bunfig.toml ${CLAUDE_PLUGIN_ROOT}/scripts/issues/issues.ts resolve *)
  - Bash(bun --no-env-file --config=${CLAUDE_PLUGIN_ROOT}/bunfig.toml ${CLAUDE_PLUGIN_ROOT}/scripts/issues/issues.ts sessions)
  - Bash(bun --no-env-file --config=${CLAUDE_PLUGIN_ROOT}/bunfig.toml ${CLAUDE_PLUGIN_ROOT}/scripts/issues/issues.ts sessions *)
---

# Report to upstream

The application files the problem where it will be fixed — the package's
repository — without naming itself, and keeps the link on its own side. Filing
is automatic once the scrub passes, because the Claude Code prompt on the
write command already shows the user exactly what leaves the machine: do not
ask a separate question first; report the URL afterwards. `file`, `track` and
`deps --file` write to GitHub, so they are not pre-approved: Claude Code shows
the whole command, report JSON included, and asks. That prompt is the user's
look at exactly what leaves the machine. `resolve` and `sessions` only read and
need none.

Every command runs from the application's checkout (or takes `--cwd <dir>`).

## 0. First use in an application: its domains

Look for `.nxgt-issues.json` at the repository root with an `appDomains` list.
If it is missing or the list is empty, ask the user (AskUserQuestion) which
domains the application uses (production, staging, admin, API), then create
it:

```json
{ "appDomains": ["example-app.com", "admin.example-app.fr"] }
```

When the user says the application has no domain of its own, write
`{ "appDomains": [] }` — explicitly empty. Every listed domain, its registrable
domain and its main label are denied in filings. **`file` refuses (exit 3)
until the file exists with an `appDomains` list**, empty or not (an entry
counts only when it is a host with a dot; never write `"none"`): a product name
derived from a domain is only caught once the domain is listed. Bare domain
names are rewritten to `<host>` either way.

A private repository whose stem is a common word (`acme-compose`) is denied by
its full name only. When the product is known in prose by that word, add it:
`{ "appDomains": [...], "denyTerms": ["Compose Cloud"] }`.

## 1. Resolve

```bash
bun --no-env-file --config=${CLAUDE_PLUGIN_ROOT}/bunfig.toml ${CLAUDE_PLUGIN_ROOT}/scripts/issues/issues.ts resolve <package>
```

It prints `<package> -> owner/repo (public|private, installed x, latest y)`, or
`refused: <reason>` with a hint (exit 2). **On a refusal, tell the user the
reason and the hint, and file nothing** — no other route, no hand-written `gh
issue create`. Reasons: `no-repository-field` (ask the package's session to add
`repository`), `not-owner`, `issues-disabled`, `archived`, `not-found`,
`unknown-package`, `rate-limited`, `unreachable`.

For an outdated dependency, `bun --no-env-file --config=${CLAUDE_PLUGIN_ROOT}/bunfig.toml ${CLAUDE_PLUGIN_ROOT}/scripts/issues/issues.ts deps <package>` prints the rows behind
their latest release (read-only, but not pre-approved: it prompts); `bun --no-env-file --config=${CLAUDE_PLUGIN_ROOT}/bunfig.toml ${CLAUDE_PLUGIN_ROOT}/scripts/issues/issues.ts deps <package> --file` puts them in the
package's one rolling dependencies issue (a write: it prompts like `file`). Then skip to step 5.

## 2. Write a minimal reproduction from scratch

The scrub has known limits: it does not detect prose secrets ("the password is
…"), variable indirection (`const X = '…'; secret(X)`) or XML elements
(`<password>…</password>`). So never paste a real value anywhere in the
report; the reproduction is written from scratch, with invented values.

Never paste application code, paths, logs, names, domains or data. Write a new,
minimal example against the package's public API that shows the problem, with
generic names (`user`, `item`, `example.com`). Include the versions involved,
what you expected, what happened, and a generic workaround if there is one.

## 3. File

```bash
bun --no-env-file --config=${CLAUDE_PLUGIN_ROOT}/bunfig.toml ${CLAUDE_PLUGIN_ROOT}/scripts/issues/issues.ts file <<'JSON'
{
  "package": "@nxgt/example",
  "kind": "bug",
  "title": "parse() drops the last item of a list",
  "symptom": "parse drops the last item of a list",
  "summary": "Parsing a comma-separated list loses its final element.",
  "versions": { "@nxgt/example": "1.3.0", "bun": "1.3.2" },
  "expected": "`parse('a,b')` returns `['a', 'b']`.",
  "actual": "It returns `['a']`.",
  "repro": "```ts\nimport { parse } from '@nxgt/example';\nconsole.log(parse('a,b'));\n```",
  "workaround": "Append a trailing comma before parsing.",
  "keywords": ["parse", "last", "item"],
  "note": "Also seen with bun 1.3.2."
}
JSON
```

`kind` is `bug`, `enhancement` (a missing feature that forces a workaround),
`documentation`, or `dependencies` (then `"dependencies": [{ "name", "current",
"latest" }]` instead of the text fields). `symptom` is the one line the
duplicate fingerprint is computed from: keep it about the behaviour, not the
application.

What it prints, and what to do (an error, a rate limit and a deny-list
refusal go to stderr; stdout holds the result):

| output (exit) | meaning | next |
| --- | --- | --- |
| `filed <url>` (0) | a new issue | step 4 with its number |
| `commented <url> (duplicate of #n…)` (0) | the same report existed and is open; a comment says another consumer hit it | step 4 with `#n` |
| `commented <url> (duplicate of #n, closed)` + `fixed but not released yet` (0) | the fix is merged, not published | wait for the release; keep the workaround and its marker; step 4 with `#n` |
| `released: #n reported this…` (0) | the fix is published; nothing was filed | bump the package to the fixed release and remove the workaround; only if it still fails on that release, run `file --new` |
| `refused: the application repository … is public` (2) | filing from a public application could tie it to the report | ask the user (AskUserQuestion); only with their OK rerun with `--public-app` (`file` or `deps --file`) |
| `candidates: …` (4) | open issues that may be the same | read them (`gh issue view`); same problem → `bun --no-env-file --config=${CLAUDE_PLUGIN_ROOT}/bunfig.toml ${CLAUDE_PLUGIN_ROOT}/scripts/issues/issues.ts file --duplicate-of <n>` with the same JSON; different → `bun --no-env-file --config=${CLAUDE_PLUGIN_ROOT}/bunfig.toml ${CLAUDE_PLUGIN_ROOT}/scripts/issues/issues.ts file --new` |
| `refused: <deny list could not be built>` (3) | the deny-list is incomplete: no `appDomains` configured, the owners' private repositories (or the token's organisations) could not be listed or came back empty, a workspace pattern could not be expanded, the directory is not in a git checkout, or `git config` failed | fix the named configuration (`.nxgt-issues.json`), or run `gh auth status`; never file by hand. Applies to `deps --file` too |
| `refused: the text is not anonymous…` (3) | a private term or a credential was found | rewrite the named parts generically and run `file` again; never work around the scrub |
| `refused: <reason>` (2) | the gate refused (exit 2 is also `NXGT_ISSUES_DISABLE`, which prints that on stderr) | tell the user; file nothing |
| `rate-limited: …` (5) | GitHub throttled the token | tell the user when calls resume; do not retry in a loop |
| `… was refused (permission)` on stderr (6) | the token lacks a permission | tell the user; `gh auth status` |

## 4. Track it in the application

```bash
bun --no-env-file --config=${CLAUDE_PLUGIN_ROOT}/bunfig.toml ${CLAUDE_PLUGIN_ROOT}/scripts/issues/issues.ts track <<'JSON'
{ "upstream": "owner/repo#12", "package": "@nxgt/example",
  "title": "parse() drops the last item", "summary": "We append a comma meanwhile." }
JSON
```

It opens (or refreshes) a private issue in the application's repository,
labelled `upstream`, linking the upstream issue. It refuses when the
application's repository is public, because that would tie the application to
the anonymous issue: tell the user instead.

**In a public application** (the user agreed to `--public-app`): add no
issue-number markers and open no tracking issue without the user's explicit
OK — both are public and point at the anonymous report. Ask; without a yes,
mark the workaround with a plain `// Temporary: workaround for an upstream bug`
and keep the URL in the reply to the user only.

Otherwise mark every workaround in the code with the upstream issue:

```ts
// Temporary, until @nxgt/example#12
```

Then run `track` again so the tracking issue lists the markers (it finds them
with `git grep`).

## 5. Put an agent on the issue, tell the sessions

**Whoever reports an issue delegates an agent on it** (owner, 2026-10-27):
every issue filed here, whether a bug, a missing feature, a wrong doc or a gap
(a component, a reusable part), gets, right after filing, a fresh agent in a
worktree of the package's repository
(`~/workspace/worktrees/<repository>/<slug>`), one agent per issue, working it
with `fix-a-reported-issue`. No owner question first and no waiting for the
package's session; the owner is asked only about a real design doubt. The
agent works it like any slice under "Merges and releases"; with no session
open on the package, this session publishes it. The application keeps its
workaround marked `Temporary, until <pkg>#<n>` until the release.

Once the fix is merged, this session informs the related sessions when needed
(below). It is information only: nobody is asked to act.

```bash
bun --no-env-file --config=${CLAUDE_PLUGIN_ROOT}/bunfig.toml ${CLAUDE_PLUGIN_ROOT}/scripts/issues/issues.ts sessions owner/repo
```

It lists the live sessions whose repository depends on a package of
`owner/repo`. With `ListAgents`, find the session working in `owner/repo`
itself and those listed: send **one** `SendMessage` to each that has to be
told, once the fix is merged — the package's session, if one is open (the issue, the PR,
the merge commit; nothing to do), and a consumer that uses the affected API
(the URL and the workaround). The publish of the fix is announced under
"Merges and releases" (`~/.claude/CLAUDE.md`) and always asks every consumer
to bump; "uses the affected API" filters only the extra adapt note. None when
nobody has to be told. The
message to the package's session stays with this session; when there are
several consumer sends, they go to an agent with `model: "sonnet"` ("Bulk
messages between sessions go to Sonnet", "Token economy" in
`~/.claude/CLAUDE.md`).

## 6. Report

Tell the user the upstream URL, the tracking issue URL, and the markers added.

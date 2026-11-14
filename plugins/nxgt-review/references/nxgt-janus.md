# `code-reviewer` in nxgt-janus

nxgt-janus is an embeddable, typed alternative to the Ory suite: a library the
application runs in its own process, whose persistence is a **port** the
developer may implement. A Bun workspace published privately under
`@softistx` to the owner's registry, npm.softistx.com (Verdaccio, since
2026-11-14; also to GitHub Packages for 30 days), with changesets, fourteen packages:
`@softistx/janus` (entry points `.` for identities,
`./permissions`, `./conformance`), the adapters `@softistx/janus-drizzle`,
`@softistx/janus-mongo` and `@softistx/janus-redis`, the wiring kit
`@softistx/janus-kit` (`./drizzle`, `./mongo`), the integrations
`@softistx/janus-hono`, `@softistx/janus-graphql` (an Envelop plugin with the user
on the context and the `@authenticated` and `@permission` directives),
`@softistx/janus-mail` (the flows' e-mails, built with Maizzle at this
repository's build and sent through an `@softistx/mail` transport) and
`@softistx/janus-telemetry`, the OAuth 2.1 add-on `@softistx/janus-oauth`
with its store `@softistx/janus-oauth-mongo`, the social sign-in providers
`@softistx/janus-social`, and `@softistx/janus-webhooks` (with its own
`./conformance`) with its adapter `@softistx/janus-webhooks-redis`. A package
given no subpath here has the one entry point `.`; the kit has no `.`. Its
audience is outside this organisation, so type safety is the selling point
and has to be **measured**. The worst defects here compile and pass: an
adapter that turns an outage into `null`, a second copy of `StoreFailure`, a
refusal the types stopped making.

## Measure

```bash
git ls-files ':(glob)packages/*/src/**/*.ts' ':(glob,exclude)packages/*/src/**/*.spec.ts' \
  | xargs wc -l | sort -rn | head -25
git ls-files ':(glob)packages/*/src/**/*.spec.ts' | xargs wc -l | sort -rn | head -15
```

Functions with the agent's brace-bounded `awk`, over the same file list (604
source files on `develop`, the `*.fixtures.ts` included). Then measure what
the pathspecs above leave out — the scripts and every package's `test/`,
`test/types/` included — the same way, files with `wc -l` and functions with
the `awk`, over:

```bash
git ls-files 'scripts/**.ts' 'packages/*/scripts/**.ts' 'packages/*/test/**.ts' build.ts
```

The thresholds are the agent's: 250 lines per file, 80 per function. The
`awk` does not see a class body, and this repository has two long ones
(below): check a class by hand.

The green bar, as the pull request's one job runs it (`.github/workflows/ci.yml`,
job `ci`, on `pull_request` into `develop`, `main` and `feat/**` only, the
runner from `fromJSON(vars.CI_RUNNER_LIBS || '"ubuntu-latest"')`, a cached
install). Typecheck and tests run for the packages a change touches and the
packages that depend on them (`scripts/affected.ts`), never the whole
workspace; a change to the lockfile, a root config, `.github/` or `scripts/`
selects them all:

```bash
biome ci                   # `bun run check` locally; holds the casing rule
bun run changeset:private  # no changeset names a private or unknown package
bun run build              # before typecheck: siblings resolve through dist/
git diff --exit-code -- 'packages/*/src/generated'   # the committed generated code is current
test -z "$(git status --porcelain -- 'packages/*/src/generated')"   # and none is left uncommitted
bun run typecheck          # includes every test/types/ — the type-safety measurement (affected packages in CI)
bun run test               # per package, then `bun test ./scripts/`: the root scripts/ specs (affected packages in CI)
bun run verify:artifacts   # loads every subpath; one JanusError, one StoreFailure; no test code shipped (when a package is selected)
bun run changeset:status   # pull requests only, not on changeset-release/develop
```

The pull request's CI runs `janus-drizzle` on PGlite, or on PostgreSQL 17
when a selected package's specs can use one. What the old per-PR job also ran
moved to `.github/workflows/nightly.yml`, scheduled on `develop` (a red run
there is read, not required): the whole workspace on a real PostgreSQL 17 and
`janus-drizzle` over node-postgres, postgres.js and PGlite (`full`), the
newest-peers matrix (`newest-peers`), and a `floors` job (*Floors*) that runs
the suites a README floor concerns on PostgreSQL 15, Redis 7.0 and Valkey 7.2,
then the library peers' floors, each the exact lower bound of its peer range
(fetched from npm.softistx.com with `$NPM_REGISTRY_TOKEN`). A floor or newest-peers fault is
therefore found by the nightly run, not by the pull request:

- `scripts/run-on-peer-floor.ts` (its stages in `scripts/peer-floor/`:
  `plan`, `fetch`, `stage`, `forward`) points the named packages' link to a
  peer at the floor's tarball, runs a command and puts the links back —
  `@softistx/mail` 1.3.0 under `janus-mail`, `@softistx/mongo` 0.27.0 under
  `janus-mongo`, `janus-oauth-mongo` and the kit, `@softistx/redis` 0.14.0,
  `@softistx/drizzle` 0.8.0 and `@softistx/telemetry` 0.3.0 under the
  packages that peer them. It never touches a `package.json` or `bun.lock`.
- `scripts/run-in-floor-project.ts` (its stages in `scripts/floor-project/`:
  `plan`, `manifest`, `copies`, `layout`) is for a floor the rest of the
  workspace also resolves, which a link would duplicate: it packs the
  package and its `workspace:` siblings into a scratch project with the
  floors, asserts one copy of each `--single` floor and that the sources and
  the packed package resolve every floor, runs the command in a copy of the
  package, and removes the project — `@softistx/janus-graphql` on `graphql`
  16.9.0 (`--single`), `@envelop/core` 5.0.0, `@graphql-tools/utils`
  10.0.0 and `graphql-ws` 6.0.0, an optional peer whose WebSocket specs
  run there too, and `@softistx/janus-oauth`'s `/graphql` subpath on
  `graphql` 16.9.0.

Both forward SIGINT and SIGTERM through `scripts/peer-floor/forward.ts`, and
their specs hold that everything is put back after a success, a failure and
a signal. A floor that fails there means the README is wrong; a change that
makes it green by testing a newer version is a finding, and so is a README
that states a new floor without a step in that job. A floor linked over
when the workspace resolves the same peer elsewhere (two copies of
`graphql`) belongs in `run-in-floor-project.ts` instead. Run them locally
only as `AGENTS.md` (*Tests*) shows, after `bun run build`; a stale link
`run-on-peer-floor.ts` refuses, or a name `run-in-floor-project.ts` cannot
resolve, is fixed by `bun install`.

You may run all of it; none of it publishes. Run the suites **one package
at a time** — `(cd packages/<name> && bun run test)`, which is
`bun test src` but for `janus-mail`'s `bun test src scripts`. The Redis,
mongod and PostgreSQL suites start their own servers (Redis built once into
`.cache/redis`, mongod from `.cache/mongodb`, PGlite in process unless
`JANUS_POSTGRES_URL` points at a server), so no live stack is needed. The
root `test` runs the packages in parallel, and `test/build-lock.ts` lets one
of up to three suites build the Redis while the others wait.

## Invariants

- **An absence is `null`; a failure throws `StoreFailure`.** A method of a
  port that can find nothing answers `null` (or `false`, or an empty page); a
  refused connection, a timeout, a bug throws. A `catch` that returns `null`,
  `false` or `[]` in an adapter is the worst finding here: it turns an outage
  into a silent lockout. `undefined` for an absence is a finding too. In
  `packages/janus`, `src/auth/outage.scan.spec.ts` also reads every fixtures
  file under `src/auth/`, `src/permissions/` and `src/stores/`: no `catch`,
  no two-argument `.then`.
  `grep -rn "catch" packages/janus-*/src --include=*.ts | grep -v spec`
- **One `StoreFailure`: `@softistx/janus` is a peer, never a dependency.** Every
  adapter and integration declares `@softistx/janus` in `peerDependencies`
  (`workspace:^`), **defines no error class**, and throws and tests
  `instanceof` against the peer's. The three guard rails stay: the peer, the
  one-class-per-entry scan (with its peer-range checks) in
  `verify:artifacts`, the `instanceof` probe in the conformance suite.
  `build.ts` keeps `splitting: true`. `setOf()`'s mark stays a `Symbol.for`
  property, for the same reason.
  `grep -n '"@softistx/janus"' packages/*/package.json; grep -rn "class .* extends" packages/janus-*/src`
- **No `snake_case`, anywhere** — record fields, options, errors, wire
  formats. Held by Biome's `useNamingConvention`; an override or a
  suppression that widens it is a finding. Error codes are `SCREAMING_SNAKE`
  and that is not an exception: they are data values, not identifiers. Nor
  are the mail catalogues' kebab-case keys, which are `@softistx/mail-presets`'
  names in JSON. **SQL identifiers are `snake_case`, and that is the one
  exception** — PostgreSQL's vocabulary, only in the `pgTable` string
  arguments; the Drizzle keys and every record a store answers stay
  camelCase. `test/types/` is exempt in Biome's `overrides`, so refused
  shapes can be written.
- **No import extensions.** `from './engine'`, never `'./engine.js'`, in
  sources and in emitted declarations. Resolution is bundler only; a change
  aimed at `nodenext` consumers is out of contract (merged once as #16,
  reverted in #17).
  `grep -rnE "from '\.[^']*\.(js|ts)'" packages/*/src`
- **Generated code lives in a `generated/` folder** (`src/generated/mail.ts`,
  `src/generated/locales.ts`, `src/generated/codes-left.ts` in `janus-mail`), never as a `.generated.ts` or
  `.gen.ts` suffix. It is committed, excluded from Biome by `!**/generated`,
  and CI diffs it after the build.
- **Type safety is counted.** A public method that refuses something has a
  `@ts-expect-error` case in its package's `test/types/`, and the README
  states the count ("N plausible mistakes, N refused at compile time"). A
  case added without the count, or a count that went down, is a finding. A
  refusal that also refuses the correct call is a bug: the shapes that must
  keep compiling live beside the refusals. A name picked from a list goes in
  a type parameter's constraint, so an editor completes it; the specs
  `src/permissions/completions.*.spec.ts` measure that.
- **No `any` in the public surface** — `noExplicitAny` stays on, as do
  `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. `AGENTS.md`
  names the last for `packages/janus`. The strict flags live in the root
  `tsconfig.base.json`, which every package's `tsconfig.json` extends; the
  base has no `experimentalDecorators`, `emitDecoratorMetadata`, `allowJs` or
  `strictPropertyInitialization: false`, and a package that turns a flag off
  or puts one back is a question — *observed in the tsconfigs, not stated in
  `AGENTS.md`*.
- **Two sides, each usable alone.** `.` never loads `src/permissions/`,
  `./permissions` never loads `src/auth/`; `src/entries.spec.ts` walks the
  runtime graph. Something both need goes in a shared directory
  (`src/stores/guard.ts`), never in one side imported by the other.
- **The verbs and errors of nxgt-data**: `create*` has no I/O and is
  synchronous; a wiring refusal is a bare `TypeError`, a call-time refusal a
  class with a `code`; a message reports a shape, never a value, names the
  call the consumer wrote, and never contains a URI; `process.emitWarning` is
  the only logging channel.
- **The one call-time `TypeError`, in `@softistx/janus/permissions`.** An id
  `grant()` or `revoke()` cannot store — notation characters, a NUL, a lone
  surrogate — is a bare `TypeError`: a grant writes the application's own
  ids, so a bad one is its bug. The reads a request reaches, `can()` and
  `list()`, answer such an id as an absence and never throw on it. A read
  that throws on one, or a grant that answers it quietly, is a finding.
- **A new package starts `"private": true`, and a private package gets no
  changeset.** Removing the flag is a commit of its own, with the changeset
  that versions it. `changeset:private` enforces the second half. All
  fourteen packages are publishable now (`publishConfig` points at
  `https://npm.softistx.com/`, access `restricted`): a `"private": true` in an existing
  package's manifest is a finding, and a new package starts with it.

## Structure

- A function over **80** lines, or a source file over **250**; a diff that
  grows a file over 250 splits it first, as its own PR with no spec touched,
  or puts the new code in a file of its own role.
- **A split file becomes a folder of its name, with an `index.ts`**, nothing
  left beside it and its specs inside: `auth/types/`, `auth/users/`,
  `auth/sessions/`, `janus-drizzle/src/{stores,tables,relations}/`,
  `janus-mongo/src/{stores,relations}/`, `janus-telemetry/src/flows/`,
  `janus-webhooks/src/worker/`. `permissions/model/`,
  `permissions/resolve/` and janus-graphql's `directives/permission/` were
  split without an `index.ts` and are imported by file: they are in the
  known debt below, not a new finding each pass.
  *Observed (the owner's rule for the split, and the agent's), not stated in
  `AGENTS.md`.*
- **A spec split by behaviour becomes siblings**,
  `<subject>.<behaviour>.spec.ts` beside the module it tests
  (`engine.keto.spec.ts`, `list.pagination.spec.ts`), each case keeping its
  describe path and name. What they share goes in one `<subject>.fixtures.ts`
  beside them, which **holds no test, is imported by specs only, and imports
  no other fixtures file**. A helper several subjects use goes in the
  package's `test/` instead (`packages/janus/test/rejection.ts`,
  `janus-webhooks/test/deliveries.ts`); `test/` holds cross-subject helpers
  only. A split spec's server stays one per file (`redisPerFile()`,
  `mongoPerFile()`). Both of these answer nothing:
  `grep -ln "from '[^']*\.fixtures'" $(git ls-files '*.fixtures.ts')` and
  `grep -rln "\.fixtures'" packages/*/src packages/*/test | grep -v '\.spec\.ts$'`.
- **Every `tsconfig.build.json` excludes `**/*.fixtures.ts`** beside
  `**/*.spec.ts`, so no fixture ships, and `verify:artifacts` does not count
  one as a build input. A new package without the exclude is a finding;
  `grep -L 'fixtures' packages/*/tsconfig.build.json` answers nothing.
  `verify:artifacts` measures it too: a packed tarball holding a `*.spec.*`,
  a `*.test.*`, a snapshot or a `<subject>.fixtures.*` fails as
  `<package>: the tarball ships test code: dist/x.fixtures.d.ts`. The
  pattern is `TEST_CODE` in `scripts/artifacts/tarball.ts`, the same files as
  sources are `NOT_A_BUILD_INPUT` in `scripts/artifacts/stale.ts`: a new
  kind of test file added to one and not the other is a finding — the
  pairing *observed in their doc comments, not stated in `AGENTS.md`*.
- **A fixture that ships is a plain `fixtures.ts`**, with no dotted prefix
  (`janus/src/conformance/fixtures.ts`, `conformance/relations/fixtures.ts`,
  `janus-webhooks/src/conformance/fixtures.ts`). A `*.fixtures.ts` imported
  by production code, or a shipped `fixtures.ts` given a prefix, is a
  finding.
- **`test/types/` split by behaviour becomes `test/types/<area>/`**, one file
  per behaviour and a `fixtures.ts` for what they share
  (`packages/janus/test/types/{auth,permissions,port}/`); the numbering of
  the cases runs across the folder. `test/types/refusals.ts` stays the
  top-level list.

**Known debt to split** (measured on `develop` at `fccb5cd`, 2026-10-06) — each stays in the tally until it is gone, and a
diff that grows one is a finding.

- Files over 250: **none** under `packages/*/src`, `janus-graphql`,
  `janus-webhooks` and `janus-webhooks-redis` included. Closest to the line:
  `janus/src/permissions/list.fixtures.ts` 247,
  `janus/src/permissions/reverse.ts` 245, `janus-redis/src/stores.ts` 237,
  `janus-webhooks-redis/src/queue.ts` 229,
  `janus-webhooks/src/conformance/cases/queue.ts` 228 and
  `janus-hono/src/permission.ts` 225 — a diff that pushes one over is the
  finding. `janus-redis/src/scripts/` is a folder now, `sessions.ts` its
  longest at 137. The second factor's steps were split one module per step
  (#139): `lifecycle.ts` is 69, and `janus-mail/src/options.ts` is 215.
- Functions over 80, by the agent's `awk`: **none**. Longest:
  `signIn` (`janus/src/auth/users/sign-in.ts:28`) 74, `sessionStore`
  (`janus-drizzle/src/stores/sessions.ts:8`) 73.
- Class bodies, which the `awk` does not see: `class Reverse`
  (`janus/src/permissions/reverse.ts:35`) 211 lines and `class Walk`
  (`janus/src/permissions/walk.ts:22`) 142 — each one traversal's state and
  its steps, no method over 80 (measured with TypeScript's parser).
- Folders split without an `index.ts`: `janus/src/permissions/model/`,
  `janus/src/permissions/resolve/`, and `janus-graphql/src/directives/permission/`
  (`enforce`, `model`, `path`, `validate`), whose specs
  `permission.<behaviour>.spec.ts` and `permission.fixtures.ts` sit beside
  the folder in `directives/`. Adding the `index.ts` and moving the specs in
  is a move with no spec's content touched.
- No spec under `packages/*/src` is over 250 (the longest,
  `janus-mail/src/render.spec.ts` 233, then `auth/sessions/index.spec.ts` and
  `auth/second-factor/flows.events.spec.ts`, 229 each).
- Outside the pathspecs, one function over 80:
  `janus/test/types/auth/allowed.ts:11` 84 — type-safety cases in one
  never-run function. Splitting it by behaviour, with the case numbering
  kept, is the move; a case added to it is the finding. (`secondFactor` in
  `janus/test/types/auth/second-factor.ts` is no longer over 80.) No file
  over 250. The longest files are `janus/test/types/refusals.ts` 236,
  `scripts/check-nxgt-versions.spec.ts` 221, `janus-graphql/test/harness.ts`
  207, `janus-mail/test/types/option-refusals.ts` 204,
  `janus-graphql/test/socket.ts` 183, `scripts/publish.ts` 180,
  `scripts/run-in-floor-project.ts` 178, `janus-hono/test/app.ts` and
  `janus-drizzle/test/db.ts` 175 each, `janus-mail/scripts/build-mail.ts`
  174. The next longest functions are near the line:
  `isolatedInstallPerCase` (`scripts/run-on-peer-floor.fixtures.ts:42`) 77,
  `setup` (`janus-graphql/test/harness.ts:38`) 77, `workspacePerCase`
  (`scripts/run-in-floor-project.fixtures.ts:39`) 72 and
  `scripts/publish.ts:112` 65.

## Deliberate — do not report

- **The persistence port.** `nxgt-data` forbids one; here the port is the
  product, argued in `AGENTS.md`. What stays forbidden is factoring across
  packages.
- `null` rather than `undefined`, Standard Schema rather than Zod, a
  redefined `CursorPage`/`pageLimit` and `Clock`/`fixedClock` (`fixedClock`
  shipped, not test-only).
- The skeleton copied from nxgt-data (the fourth copy), with
  `verify-artifacts.ts` split into `scripts/artifacts/`, as `AGENTS.md`
  declares beside the skeleton rule and in its duplication table. The split
  was made here first; nxgt-data (softistx/nxgt-data#135), nxgt-http
  (softistx/nxgt-http#53) and nxgt-core (softistx/nxgt-core#152) have since
  split theirs module for module. All four copies hold the same three
  checks: the test-code check, the `newestMtime` guard that reports an
  unbuilt package as `no dist/`, and `missingFiles`, whose spec holds that a
  `files` entry `dis` is not covered by `dist/`. The differences that remain
  are declared: `browser.ts` is nxgt-core's alone; and `check-changesets.ts`, the two floor scripts
  `run-on-peer-floor.ts` and `run-in-floor-project.ts`, and their
  `scripts/peer-floor/` and `scripts/floor-project/`, are this copy's alone.
  `check-nxgt-versions.ts`, its spec and `nxgt-versions.yml` are copied into
  nxgt-core (the script byte for byte but its header, the spec but the one
  package it expects to find, `@nxgt/ory-sdk`) and nxgt-data, which
  reads every `<folder>/*` workspace glob, `examples/*` included, exits 2 on
  any other glob (`folderOf`), and counts a private workspace's
  `dependencies` (`manifestOf`); nxgt-http has no external `@nxgt/*` to
  track. A fix to a check in one copy and not the others is still reported.
- The Redis `test/server.ts` and `test/build-lock.ts` in `janus-redis`,
  `janus-kit` and `janus-webhooks-redis` — byte-identical, and both CI jobs
  key their Redis cache on the three `server.ts`, not on `build-lock.ts`.
- The Redis script runner and reply reader in `janus-redis/src/{stores,replies}.ts`
  and `janus-webhooks-redis/src/{queue,replies}.ts`, with every difference
  the table in `AGENTS.md` lists — the failure's message, a `runner` with no
  `slot`, a lazy `argsOf(operation)` for an eager `args`, the two `count`
  readings, `type`/`failure` and `unreadable`. A difference it does not list
  is drift.
- `test/case.ts` in `janus-redis`, adapted in `janus-webhooks-redis`; both
  end with `redisPerFile()`.
- The mongod helper in `janus-mongo/test/server.ts` and `janus-kit/test/mongo.ts`;
  the DDL helper over `defineJanusTables()` in `janus-drizzle/test/db.ts` and
  `janus-kit/test/postgres.ts`.
- The conformance helpers (`equal`, `ok`, `rejects`, `isOurs`,
  `describeSuite`, `fromGlobals`) in `janus/src/conformance/{assert,describe}.ts`
  and `janus-webhooks/src/conformance/{assert,describe}.ts`. Both `isOurs`
  take the error's `name`, because the bundle renames `StoreFailure` to
  `StoreFailure2`, and their bodies are identical; the copy has no `isNull`.
- The integrations' reading of `janus()` and of a refusal — `Auth`,
  `UserOfAuth`, and the fields a client may read from a `JanusError`
  (`issues`, `minLength`, `attemptsLeft`, `retryAfter` and its `Retry-After`
  header) — in
  `janus-hono/src/{session,errors}.ts` (`bodyOf`) and
  `janus-graphql/src/{types,errors}.ts` (`actionable`). The status table is
  not duplicated: both answer `@softistx/janus`'s `statusOf`, and a third copy
  of it is a finding. Never `reason`, `login` or a cause in either.
- The characters no object id may hold (`@`, `#`, parentheses), the empty id
  and what no store keeps (a NUL, a lone surrogate), in
  `janus/src/permissions/input.ts` (`RESERVED`, `idOf`),
  `janus/src/stores/storable.ts` (`isStorable`) and
  `janus-graphql/src/directives/permission/enforce.ts` (`UNNAMEABLE`,
  `isNameable`): `can()` refuses the first with a `TypeError` and holds the
  second for nobody, `@permission` answers both `NOT_FOUND` before asking. One changed without the other turns an id the
  core refuses into a 500.
- The renewed cookie and the `report` of a 5xx, in `janus-hono/src/session.ts`
  and `src/errors.ts`, `janus-graphql/src/renewal.ts` and `src/report.ts`, and
  `janus/src/auth/sessions/presented-token.ts`: sent only when `authenticate`
  answered `renewed`, only to a request that presented the token as the
  session cookie, never over a `Set-Cookie` of the same name. A change to one
  copy not made to the others is a finding.
- Freshness, `now - authenticatedAt >= maxAge` refusing with
  `StepUpRequiredError`, in `janus/src/auth/sessions/fresh.ts` (`assertFresh`)
  and `janus-hono/src/fresh.ts`; both refuse **at** `maxAge`. `janus-graphql`
  calls `assertFresh` instead of copying it.
- `janus-mail`'s committed `src/generated/` (`mail.ts`, `locales.ts`,
  `codes-left.ts`), whose `mail.ts` header says to git-ignore it — a declared
  divergence; the header is the generator's.

For each, **do** report a fix made to one side and not the other, and a
drift the table does not describe.

## Layering and packaging

- `@softistx/janus` depends on nothing in the workspace. Every other package
  takes it as a required peer. A package that wraps an nxgt library peers it
  by range, `>=<floor> <1` for a `0.x` (`@softistx/drizzle`, `@softistx/mongo`,
  `@softistx/redis`, `@softistx/telemetry`), and the driver beneath it too; a caret
  on a `0.x` is a finding. `@softistx/mail` is the one that moved on: `>=1.3.0 <2`. The one sibling dependency is
  `@softistx/janus-redis` inside `janus-kit`, which the application never
  imports. The sibling peers, *observed in the manifests*:
  `janus-webhooks-redis` peers `@softistx/janus-webhooks` (required), and
  `janus-kit` peers `@softistx/janus-drizzle`, `@softistx/janus-mongo` and
  `@softistx/janus-telemetry` (optional). `janus-graphql` peers no sibling but
  the core; its other peers are `graphql` (`^16.9.0 || ^17.0.0`: 17.0.2 in the
  `ci` job, 16.9.0 in *Floors*), `@envelop/core` (`^5.0.0`) and `@graphql-tools/utils`
  (`>=10.0.0 <13`), whose floors *Floors* runs, and `graphql-ws` (`^6.0.0`,
  optional), run there at 6.0.0. A new edge between siblings is a
  question; a sibling in `dependencies` other than the kit's `janus-redis` is
  a finding, since `AGENTS.md` forbids factoring across packages.
- `./conformance` is product surface, not a test helper: a change to a suite
  is a change to the public contract.
- **A new `UserEvent` touches `janus-webhooks` and `janus-webhooks-redis`,
  with an upgrade-order note.** Their lists of event types
  (`janus-webhooks/src/event-types.ts`, `janus-webhooks-redis/src/replies.ts`)
  are held to `UserEventType` by `satisfies Record<UserEventType, true>`, so
  a type added in `@softistx/janus` fails their build until it is listed, as
  `user.secondFactorEnabled` and `user.secondFactorDisabled` did in #125. The
  same change lists it in both, round-trips it in the queue conformance case
  (`janus-webhooks/src/conformance/cases/queue.ts`), carries a minor
  changeset for `@softistx/janus`, `janus-webhooks` and `janus-webhooks-redis`
  together (the peers are `workspace:^`, so their ranges move with it), and
  says in both READMEs how to upgrade: the receiver before the sender, and
  the new types held back from an endpoint until every process sharing the
  queue is upgraded. A new event type without the note, or a list widened to
  `string` to dodge the `satisfies`, is a finding — *observed in the READMEs
  and #125, not stated in `AGENTS.md`*.
- `janus-mail`'s Maizzle, Vue, Tailwind and `@softistx/mail-*` build packages are
  devDependencies, Maizzle pinned exact and direct; no `postinstall`. What a
  build writes outside `dist/` goes beside it (`packages/janus-mail/mails/`),
  never in it.
- A change to a `package.json` lands with its `bun.lock` in the same commit
  (CI installs frozen); a lock-only bump of an `@nxgt/*` or `@softistx/*` devDependency gets an
  empty changeset.
- `bunfig.toml` carries the registry and the token (`[install.scopes]`,
  `@softistx` on `https://npm.softistx.com/`, `$NPM_REGISTRY_TOKEN`), never
  `.npmrc`; `@nxgt/*` and `@alxia/*` devDependencies still come from npmjs. Every package MIT with
  its own `LICENSE`, and `typescript` `^6.0.3 || ^7.0.0` as a peer in every package (the
  root pins `~6.0.3`) — *observed, not stated in `AGENTS.md`*.
- `scripts/publish.ts` publishes each unpublished version to npm.softistx.com
  first (`$NPM_REGISTRY_PUBLISH_TOKEN`) and, for 30 days, to GitHub Packages
  (`$GITHUB_TOKEN`), asking each registry on its own and skipping a version it
  holds; each `bun publish` gets a throwaway bunfig (`--config`) with that
  registry's token, since Bun sends the loaded bunfig's `@softistx` token to
  any `--registry`. A dependent of a failed package is skipped
  (`publishInOrder`, `scripts/publish-package.ts`; the registry checks are in `scripts/publish-registries.ts`). A consumer's `bun.lock`
  holding `npm.pkg.github.com` is a finding.
- A README is the npm page, with the six sections *Install*, *API*,
  *Traps*, *Documentation*, *Type safety, counted*, *Licence*, and the
  refusal count; the detail lives in the package's `docs/`, and the words
  follow `packages/janus/docs/guide/vocabulary.md`.
- Commit messages: "Commits" in the owner's global `~/.claude/CLAUDE.md`,
  which that repository's `AGENTS.md` cites ("Commits and merges"); what is
  its own: the scope is a package's directory name without `@softistx/` (two
  packages as `docs(janus, janus-telemetry): …`), no scope for a change to
  the repository (`ci:`, `chore:`, `docs:`), `build` for build configuration
  (tsconfig, bundler, packaging), and an identifier at the start of the
  description keeps its case (`fix(janus-hono): bindJanus binds …`). Commits
  before 2026-10-23 used capitalised summaries and are not flagged. Pull
  requests merge with a merge commit, never squashed or rebased.

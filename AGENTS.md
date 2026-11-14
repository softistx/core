# AGENTS.md

Instructions for any coding agent working in `nxgt-core`.

## What this repository is

The shared `@softistx/*` packages that the two consumer repositories both
depend on. Until 2026-09-06 each monorepo carried its own copy under
`packages/`, and the copies had forked: `shared-mongo` differed by ~1430 lines,
`shared` by ~260. This repository is the single copy, published to npm.softistx.com (private, and to GitHub Packages for 30 days from 2026-11-14) under
the `@softistx` scope; until 2026-11-05 they were `@nxgt/*` on the public npm
registry.

"The consumer monorepo" is this file's name for the one private repository, beside `nxgt-federation`, that consumes these packages. No private application name appears anywhere in this repository, nor an internal name for the set of applications ("the parc", "the estate") (owner, 2026-10-11): use generic wording such as "the consumer monorepo" or "the applications that use these packages". Repository names under `nxgt-*` are fine.

It holds fourteen packages: the nine extracted from the consumer monorepo, the two
that existed only in `nxgt-federation` — `shared-events`, `shared-graphql` —
`env`, written here on 2026-09-22 and the first with a `bin`, and `i18n-vue`,
written here on 2026-09-27 from the Vue layer of nxgt-mail's
`@nxgt/mail-i18n`, and the first with `.vue` files and a Nuxt module, and `dns`, written here on
2026-11-02 (a `DnsProvider` interface and a Cloudflare implementation). A
third from `nxgt-federation`, `datasource-rest`, moved to `softistx/nxgt-http`
on 2026-09-14, with its history. `openapi-codegen`, written here and published
from here at 0.1.0, followed it there the same day: its releases from 0.2.0 on
come from nxgt-http.

Nothing here imports application code. The dependency runs one way: apps depend
on these packages, never the reverse.

## Rules every repository shares

Worktrees, integration branches, commits, merges and releases, questions to
the owner and how sessions work together are the owner's global rules, in
`~/.claude/CLAUDE.md`; they are not restated here. What follows is
`nxgt-core`'s own.

## Layering

```
shared-logging   shared-openapi   shared-events   i18n   env   i18n-vue   dns   security   (no internal dependencies)

package             depends on
shared-exceptions   i18n
shared              shared-logging, shared-events
shared-mongo        shared, shared-exceptions, i18n, shared-logging
shared-storage      shared-mongo, shared, shared-exceptions, i18n, shared-logging
shared-hono         shared-mongo, security, shared, shared-exceptions, i18n, shared-logging
shared-graphql      shared-mongo, security, shared, shared-exceptions, i18n, shared-logging
```

Each row is a package's direct `@softistx/*` dependencies, and names only rows
above it. The manifests are the source of truth:
`grep -n '"@softistx/' packages/*/package.json`.

`env` has no dependency at all, internal or external, on purpose: it is the one
package a repository runs with `bunx` before it has installed anything, and it
carries the only `bin` in the workspace (`nxgt-env`). `build.ts` refuses a `bin`
whose target lacks a `#!` line and `verify:artifacts` runs every declared bin
with `--help`, so both halves of that are checked on the artifact.

**There are no cycles and there must not be one.** A published package cannot
depend on a package that depends back on it — the version bump has no fixed
point and changesets cannot order the release. Federation's `shared` ↔
`shared-events` cycle was broken on the way in; do not reintroduce that shape
by "just re-exporting" something from a lower layer.

## The build, and why declarations are the hard part

Every package is built by the one `build.ts` at the root, which each package
invokes as `bun run ../../build.ts`. There is one script rather than one per
package because they differ only in their entry points. It produces two things:

- **JavaScript**, from `Bun.build` with `packages: 'external'`. A library must
  never bundle its dependencies. `mongoose` above all: its model registry is a
  process singleton, and `@softistx/shared-mongo` re-exports it, so a second copy
  in the graph means models registered against one connection and looked up on
  another.
- **Declarations**, from `tsc --emitDeclarationOnly` against
  `tsconfig.build.json` — which excludes `*.spec.ts`, while `tsconfig.json`
  still typechecks them.

Every check runs with `skipLibCheck: true`, which also skips the hand-written
`packages/shared-mongo/src/types/*.d.ts` that augment mongoose's `Model`.
`bun run typecheck:declarations` (part of `typecheck`, so CI runs it) re-checks
shared-mongo with `--skipLibCheck false` and fails only on diagnostics in its
own files, or a TS2428/TS2717 naming a declaration it augments — third-party
noise such as `@types/nodemailer`'s TS2430 is ignored. TS2428 is reported on
both declarations; the shared-mongo half is always present.

Entry points are declared per package under `nxgt.entrypoints` in its
`package.json`, and each one must have a matching key in `exports`. A consumer
importing `@softistx/shared/helpers` resolves through that map; adding a subpath
means adding both.

### Nothing emitted declarations before this repository existed

In the monorepos these packages exported `src/index.ts` directly and
`tsconfig.base.json` set `noEmit: true`. Emitting for the first time surfaced
two classes of failure that a `--noEmit` typecheck can never catch:

**TS2883 — "the inferred type cannot be named".** An inferred return type
whose type lives in a nested `node_modules` path gets that path written into
the `.d.ts`, where it does not exist for a consumer. It hit
`createLogger` (winston, reached through `shared-logging/node_modules`) and
four `MinioService` methods (minio's internal type module). The fix is always
an explicit annotation naming the type through something the consumer can
resolve — `@softistx/shared-logging` exports `Logger` for exactly this, and
`minio.service.ts` names its result types through the public `Client`
(`Awaited<ReturnType<Client['putObject']>>`) rather than duplicating shapes.

**Hand-written `.d.ts` files are copied, not emitted.** `tsc` passes them
through untouched, so an ambient module augmentation would never reach `dist/`
and the type it declares would silently vanish for every consumer —
`shared-mongo`'s `types/pagination.d.ts`, which declares `Model.paginate`, is
the one that matters most. `build.ts` copies them, and **fails** if a copy
would overwrite something `tsc` emitted: that means a `.d.ts` sits next to a
`.ts` of the same basename and the copy would replace a module's real API with
an ambient file. `shared-logging/src/logger.d.ts` was exactly that, a dead
duplicate of `src/types/hono.d.ts`, and it was deleted.

### `export * from` a dependency only works at an entry point

Bun's bundler mis-compiles a star re-export of an **external** package when it
sits in a module below the entry point. It emits a `__reExport(ns, x)` whose
`x` is never declared, so the built file throws a `ReferenceError` the moment
it is imported — before any of its own code runs — while `bun run build` exits
0. It bit two packages here:

| package | was | threw |
| --- | --- | --- |
| `@softistx/shared-mongo` | `export * from 'mongoose'` in `src/mongoose.ts` | `mongoose2 is not defined` |
| `@softistx/shared-hono/mcp` | `export * from '@modelcontextprotocol/{hono,server}'` in `src/mcp/helpers.ts` | `hono is not defined` |

**The rule: every `export * from '<external package>'` must live in a file
listed in that package's `nxgt.entrypoints`.** In an entry point Bun emits a
plain `export * from "..."` passthrough and everything works. Both were fixed by
moving the line up into the entry, not by changing what is exported.

A corollary for `@softistx/shared-mongo`: inside this package, import mongoose's own
types from `'mongoose'` directly. The `@softistx/shared-mongo` import rule is for
*consumers*; routing internal type imports through `../mongoose` is what forced
the star re-export down below the entry in the first place.

To audit the rule:

```sh
grep -rn --include='*.ts' "^export \* from '[^.]" packages/*/src/
```

Every hit must be an entry point.

### A build that exits 0 is not evidence the artifact loads

Neither defect above was visible to `bun run build`, `bun typecheck` or `biome`.
Only importing the built output catches them, and the workspace never imports
it — `@softistx/*` resolves to `src/` here.

So before releasing, the packages are installed the way a consumer installs
them and every declared subpath is imported. That is `bun run verify:artifacts`
(`scripts/verify-artifacts.ts`): it packs each package, builds a scratch
manifest depending on the tarballs — with `overrides` pointing every `@softistx/*`
at its own tarball so transitive ones resolve locally too — installs, and
`await import()`s every subpath in `exports`.

Do not re-derive that by hand: the script reads the package list and the
subpaths from the manifests, so it cannot go stale against them, and it is
already wired into `changeset:publish`, which runs
`build && verify:artifacts && publish.ts`. A release cannot skip it.

`scripts/verify-artifacts.ts` only runs the stages in order and stops at the
first that fails; each lives in `scripts/artifacts/`, one module per
responsibility, with a spec beside each pure one: `packages.ts` reads the
workspace, `tarball.ts` a tarball's entries, `manifest.ts` its dependency
fields, `siblings.ts` its sibling ranges against the workspace's `workspace:` specs, `registry.ts` asks npm, `npm.ts` the npm opt-in's dependencies, then `stale.ts`, `install.ts`, `load.ts`,
`browser.ts` (the `browser` condition, which only this repository has),
`classes.ts`, `imports.ts` (served by `declarations.ts`), `types.ts` (served by `resolve-types.ts`) and `emit.ts`. The split follows nxgt-janus's copy module for module, as
nxgt-data's and nxgt-http's do, so a check added to one copy is a check to
port to the others. One check is not yet in all the others: `install.ts`'s `workspaceTypeScript` pin (the probe installs the root `typescript` range, so the lockfile job emits fixtures with tsc 6 and "Newest peers" with tsc 7) is here, in nxgt-janus and in nxgt-http (its PR #138); nxgt-data has not got it yet, and it is to port. All four hold the same three checks, each described
below: the test-code check, the unbuilt-package guard and `missingFiles`, whose
spec holds that a `files` entry `dis` is not covered by `dist/`. `browser.ts`
is this copy's alone. `imports.ts`, `declarations.ts` and their specs are
byte copies of nxgt-data's (softistx/nxgt-data#192), as in nxgt-janus, nxgt-http, nxgt-telemetry and nxgt-di, while
`accessProblems` in `manifest.ts` follows nxgt-janus's GitHub Packages version
(the `{registry, access: "restricted"}` pair), with this file's bracket access
on a manifest (`manifest['name']`), which this repository's
`noPropertyAccessFromIndexSignature` requires. A file Bun's
scanner cannot read is reported (`scanFailure`), not a crash; nxgt-http's earlier
drift is gone, since nxgt-data took it. `siblings.ts` and `siblings.spec.ts` are byte copies of nxgt-data's (softistx/nxgt-data#193, #194): `siblings.ts` reads each source `package.json` for the spec, and is exact rather than `Bun.semver.satisfies`, because a lock stale within one minor packs `^0.19.0` beside 0.19.1, which satisfies it and lets a consumer keep 0.19.0, and `satisfies` answers `true` for `garbage!!`, `latest` and `''`. `manifest.ts` also refuses a `workspace:` left in a packed field.
`types.ts`, `resolve-types.ts` and their specs, the check that each `.d.ts` import's types reach a consumer, are byte copies of nxgt-data's (softistx/nxgt-data#195) in all six repositories (nxgt-data, nxgt-janus, nxgt-core, nxgt-http, nxgt-telemetry, nxgt-di), with nxgt-data's `imports.ts`, which exports `RUNTIME_FIELDS` and `isRuntime` for it, and a `typesReachConsumer` stage after `importsDeclared` in `verify-artifacts.ts`. Outside `scripts/artifacts/`, `check-changesets.ts` is nxgt-janus's alone.
`check-nxgt-versions.ts`, its spec and `.github/workflows/nxgt-versions.yml` are
copied from nxgt-janus, the script byte for byte but for its header comment
and the spec but for the one package it expects to find (`@nxgt/ory-sdk`);
nxgt-data has a copy too, which also reads `examples/*`. nxgt-http has none:
every `@softistx/*` package there depends only on its siblings.

Then it reads each `.d.ts` import's types (`types.ts`, with `resolve-types.ts`): every package a built declaration file names must resolve types for a consumer, either its own or an `@types` package (`@scope/x` → `@types/scope__x`) in `dependencies`, `peerDependencies` or `optionalDependencies`, found in the install by Node's lookup (`<package>: dist/<file> imports "<specifier>", which ships no types, and @types/<name> is not declared`). Its own types are read for the import's subpath, close to how tsc under `bundler`, Bun's resolution, reads them, not by tsc itself: with `exports`, only that subpath's entry counts (the exact key, then the longest `*` pattern, the longer key at a tie), and in it only the conditions tsc matches there (`import`, `types`, `types@…` and `default`, in order, stopping at a `null`), never `node`, which only `node16` adds, nor `require` or `browser`. A target passes as a declaration file or TypeScript source that is there, or with a declaration file beside it (`.d.mts` beside `.mjs`). yargs 18 types `./browser` alone, so `yargs` itself fails. Without `exports`, `types`, `typings`, `main` or an `index.d.ts`, an extensionless path read as `<path>.d.ts` or `<path>/index.d.ts`; a `typesVersions` there counts as typed unresolved, since its ranges match the consumer's TypeScript. An `@types` left in `devDependencies` passes everything else, since the workspace installs it, and gives a consumer TS7016, or a silent `any` under `skipLibCheck`: nxgt-core's `@softistx/shared` shipped that with `nodemailer` (softistx/nxgt-core#194). The runtime's own (`bun`, `bun:*`, Node's built-ins, `/// <reference types="node" />`) is exempt: every package here targets Bun and lists `@types/bun` as a devDependency only, as in all five repositories, so the consumer's own `@types/bun` or `@types/node` supplies them, and an `@types/node` dependency would pin one on every consumer. A package the install does not hold (an optional peer on no registry) is printed as `skip`, not failed. Like `imports.ts`, it reads `.d.ts` files only, not a `.d.mts` or `.d.cts` a build emits.

Last, it emits the declarations of each package's `test/declarations/*.ts`
against the install, under a consumer's strict settings with this
repository's `@types/bun` (`emit.ts`, from softistx/alxia#87). An exported
value whose inferred type holds a type the entry does not export fails there
with TS2883 ("cannot be named without a reference to …"), and nowhere else:
inside the workspace a package resolves to its own folder through a symlink,
so tsc names the type by a relative path, even with the declaration build
on. `shared-hono`'s fixture is an app made of its middleware — `currentUser`,
`oryAuth`, `oryChecks`, `requireAuthenticated`, `secured`, `ketoCheck`,
`acceptQuery`, `rateLimiter`, the error handler — plus the `openapi-fetch`
client and `createMcpServerApp`; `shared-graphql`'s the Yoga plugins, the
Keto checker and the Hono mount. A middleware, plugin or builder whose type
ends up in an app's gets a case there. Neither package's `tsconfig.json`
includes `test/`, so this stage is the only compiler that reads the
fixtures; Biome lints them, and they are never built or shipped. `emit.ts`
takes the tsc run as a parameter, so `emit.spec.ts` covers it without a
pack, and it compiles with Bun's types where alxia's #87 had `types: []`,
which made a type from `bun` an error type that `skipLibCheck` hid; alxia's
copy takes these back in softistx/alxia#94, and softistx/nxgt-http#98,
softistx/nxgt-data#146 and softistx/nxgt-janus#186 carry the same module
and spec. Here
that is a precaution: neither fixture reaches a `bun` type today (measured:
the emitted `.d.ts` are the same either way), though `shared` and others
import from `'bun'`.

It fails a `files` entry the tarball holds nothing under, with
`<package>: files lists <entry>, which the tarball does not hold — build it
first, or drop it from files` — npm skips such an entry without a word, and
six packages ship a folder beside `dist/` that only `files` names: `schema/`,
`graphql/` and `openapi/` in `security`, `shared-graphql` and
`shared-openapi`, and `docs/` in `env`, `i18n-vue`, `shared-graphql` and
`shared-hono`.

It also fails a tarball that ships test code — a `*.spec.*`, a `*.test.*`, a
snapshot, or a `<subject>.fixtures.*` — with
`<package>: the tarball ships test code: <path>`. A plain `fixtures.*`
passes: the dotted prefix is what marks the fixtures specs share. Every
`tsconfig.build.json` excludes `test/` and `**/*.spec.ts`, and no `src/`
holds any other kind, so no tarball holds any today; this check is what holds
that. `TEST_CODE` in `tarball.ts` and `NOT_A_BUILD_INPUT` in `stale.ts` name
the same files, so a spec's fixtures cannot make `dist/` stale either; a new
kind of test file belongs in both. And a package with no `dist/` stops it before packing with
`<package>: no dist/` and "Run `bun run build` first" — until 2026-09-27 it
crashed on a raw `ENOENT` instead, because on Bun 1.4.2 `Bun.Glob().scan`
throws on a missing `cwd`.

This is also the only check that exercises `files`, `exports` and the
`workspace:*` -> version rewrite that `bun pm pack` performs.

### `stx-sdk` is a declared peer, and what the 404 really was

`@softistx/shared-hono` and `@softistx/shared-graphql` import `stx-sdk/auth` and
`stx-sdk/ory`. For a while this repo named `stx-sdk` in no manifest at all,
because a published version had broken every consumer's `bun install` with
`GET https://registry.npmjs.org/stx-sdk - 404`, and the conclusion drawn was
that Bun installs a peer even when it is marked optional. **That conclusion was
wrong**, and it is worth knowing why, because it cost a real declaration.

Measured on Bun 1.4.0, by packing three throwaway packages and installing each
in an empty directory:

| what the published manifest declares | consumer's `bun install` |
| --- | --- |
| optional peer on a package that is on no registry (`*`, `>=1.0.0`, `^1.0.0` — the range is irrelevant) | **exit 0** |
| **required** peer on a package that is on no registry | **exit 1**, `404` |
| `link:` in `devDependencies` | **exit 0** |

The manifest that actually broke consumers declared
`peerDependencies: {"stx-sdk": "*"}` and **no `peerDependenciesMeta` at all** —
a required peer. `optional` was never in it. So Bun behaves exactly as
documented, and the ordinary rules hold:

- A dependency's `devDependencies` are never installed by a consumer, `link:`
  included. It is untidy in a public manifest, not harmful.
- An optional peer is safe to declare whatever the range.
- **A required peer that resolves nowhere fails the install.** That is the only
  shape to avoid, and it is the one that was shipped.

`stx-sdk` is now published to the public npm registry under its own name, so it
is declared honestly: a peer of both packages, and a root devDependency so the
workspace typechecks. Nothing needs a checkout next door any more — which is
what kept CI red, since a GitHub-hosted runner has no `../stx-sdk` and
`tsc --emitDeclarationOnly` cannot emit past a missing module.

`@nxgt/material` and `@nxgt/map` are still on no registry and will stay there —
`@nxgt/material` for licence reasons, since it vendors Font Awesome Pro assets.
Anything here that comes to need them must declare them **optional**, or not at
all. Never as a required peer.

### Registry configuration lives in `bunfig.toml`, never in `.npmrc`

Bun is the package manager here, so `bunfig.toml` is where the registry and the
credential are declared:

```toml
[install.scopes]
"@softistx" = { url = "https://npm.softistx.com/", token = "$NPM_REGISTRY_TOKEN" }
```

`@softistx/*` are on the self-hosted registry npm.softistx.com (since
2026-11-14, tracking SteveGT96/nxgt-docker#58), which demands a token to
install as well as to publish. Locally `~/.zshenv` exports
`NPM_REGISTRY_TOKEN` (read) and `NPM_REGISTRY_PUBLISH_TOKEN` (publish); in CI
the install uses the org secret `NPM_REGISTRY_TOKEN` (passed to
`.github/actions/setup` as `token`, since a composite action cannot read
secrets). `scripts/publish.ts` publishes every version to npm.softistx.com
(the primary, with `NPM_REGISTRY_PUBLISH_TOKEN`) and, for 30 days, to GitHub
Packages as well (with `GITHUB_TOKEN`, `packages: write`), each from a staged
copy and each skipping a version it already has; `--dry-run` proves it
without publishing. `@nxgt/ory-sdk`, which is not in this repository, still
comes from npmjs and needs nothing.

A `.npmrc` gets the same job wrong: `${GITHUB_TOKEN}` unset expands to an
**empty** token, sent as an `Authorization` header and answered with a 401, and
a project `.npmrc` overrides the user one. Do not reintroduce it.

### The build must run before typecheck and tests

Every package's `exports` map points at `./dist/*`, so a workspace sibling only
resolves once it has been built. On a clean checkout `bun run typecheck` reports
around a hundred `TS2307: Cannot find module '@nxgt/…'` — not real errors, just
an unbuilt tree. `bun run test` is in the same position: some specs load a
sibling's built output.

Locally this never happens, because a stale `dist/` is always lying around. It
appears only in CI, which is why the workflow builds first. `bun run --filter`
builds in dependency order, so building from nothing works.

**A sibling that is only a peer is not an order.** `bun run --filter` reads
`dependencies` and `devDependencies`, not `peerDependencies`: when
`@softistx/i18n-vue` declared `@softistx/i18n` as a peer alone, the two built at once,
`i18n`'s `rm -rf dist` landed first, and `i18n-vue`'s declarations failed on
`Module '"@softistx/i18n"' has no exported member 'Path'`. A sibling peer is also
a `devDependency` (`workspace:^`), which is what orders the build.

If you see a wall of TS2307 on `@softistx/*`, run `bun run build` before believing
any of it.

### CI runs on the runner `CI_RUNNER_LIBS` names

Every job has `runs-on: ${{ fromJSON(vars.CI_RUNNER_LIBS || '"ubuntu-latest"') }}`.
The org variable names the vps runner (`["self-hosted","Linux","X64","vps"]`) since
2026-11-05: the repository is private and its GitHub-hosted minutes are used up
(owner rule: light CI runs on the vps). Never write a fixed `ubuntu-latest` or
`self-hosted` in `runs-on`. The runner is shared, so the setup action installs
Node 24 and Bun itself and no job uses a `services:` container on a fixed port.

The consequence for `verify:artifacts`: the runner has no sibling
`../stx-sdk` checkout, so the subpaths importing it are reported **skipped**
rather than failed. A different error from those same subpaths still fails.

**CI lints with the Biome `bun.lock` resolved**: `bunx biome ci`, the version
`bun run check` runs locally, and the one `biome.json`'s `$schema` names. Not
`biomejs/setup-biome` with `latest`, which linted CI with a newer Biome than
anyone ran locally. Raising Biome is a lock bump that moves the `$schema` with
it.

**Every job has a `timeout-minutes`**, sized from the 60 runs of each measured
up to 2026-09-27: 8 for CI, whose job took 1 to 2¼ minutes, and 10 for the
release, which took under two — generous, since a publish killed half-way is
worse than one waited on. Past it a run is hung, and the six-hour default holds
the runner for nothing. The weekly `nxgt versions` job, which only asks the
registry and `gh`, has 5, as nxgt-janus's does. `ci.yml` has nxgt-janus's
`concurrency` group: a pull
request's new push cancels its run in progress, and a push to `develop`, were
CI ever to run on one, never would. The release keeps its own group, which
never cancels a run under way.

### graphql 17 is a tested peer, not a hoped-for one

`@softistx/shared-graphql` peers `graphql` by `^16.9.0 || ^17.0.0`, and `bun.lock`
holds a 16. The second half was not free: on graphql 17 `getDirective` stops
applying an input field's default, so every term of 2.x's `@check` without an
explicit `id` refused the schema at build — which is why `readPermissions`
applies `@permission`'s defaults itself. `bun run test:graphql17`
(`scripts/graphql-17.ts`, spec'd beside it) moves the package's `graphql`
devDependency to 17, installs, asserts 17 is what resolves, runs the package's
typecheck and suite, and puts `package.json` and `bun.lock` back whatever
happened. CI runs it after the artifact check. `@softistx/security` peers
`graphql` by the same range (optional, since 5.0) and is not part of this run:
its specs run on its graphql 17 devDependency, and it imports nothing that 16.9
lacks.

### CI's "Newest peers" job tests the other end of every peer range

The CI job runs the lockfile: the version each peer resolved to at the last
install, older as the lock ages. `scripts/newest-peers.ts`, nxgt-data's copy
(softistx/nxgt-data, after alxia's), rewrites every manifest that installs a
peer to the newest end of its range: the last alternative of an `a || b`
range, else the range itself. The job then deletes `bun.lock`, installs,
builds, typechecks, tests (the MongoDB replica set included) and verifies the
artifacts. One range is written everywhere, so there is one version in the
tree. Today that is `stx-sdk` `>=1.1.0` (locked at 1.2.0, npm latest 3.0.0),
`nuxt` `^4.0.0`, `vue`, `graphql` `^17.0.0` and `typescript` `^7.0.0`. The
job runs green against all of them: 3.0.0 dropped `./ory`, `./kratos`,
`./keto` and `./hydra`, and nothing here imports them. Under TypeScript 7
`@softistx/i18n-vue`'s template checks fall back to `tsc`, and shared-openapi's
codegen suite runs its TS 7 branch, where the helpers refuse with the fix;
see "`typescript` is a peer, 6 or 7, widened together".

Run the script on a throwaway checkout, never commit what it writes.

**When it is red.** An upstream release can turn it red with no change here,
which is its job: it is not a required check. Read the failing step. A peer
range that no longer holds is narrowed (`<3`, say) or the code is fixed, as a
package change with a changeset. The script itself fails when a peer is
installed by nobody, or when two packages' ranges disagree.

**The one departure from nxgt-data's copy.** `UNINSTALLED` in the script
(and its spec) names three peers the job never raises: `@hey-api/openapi-ts`
and `openapi-typescript`, the optional peers `@softistx/shared-openapi`'s templates
are run with, installed at their floor as its devDependencies only so its types
compile (no spec runs them), and `@softistx/i18n-vue`'s optional `vite`, which no
workspace installs. Any other peer nobody installs still fails the script.
Without the list the script fails at once on `vite`. The job also keeps its own
`timeout-minutes` of 8, as CI's.

### A new `@nxgt/ory-sdk` is found by a schedule, not by memory

Three packages peer `@nxgt/ory-sdk` by `>=0.1.0 <1` —
`@softistx/security` as an optional peer, `@softistx/shared-hono` and
`@softistx/shared-graphql` as required ones — and their specs run only the version
`bun.lock` holds: a new 0.x release is admitted
by the range the day it is published and tested by nobody until the lock is
bumped. The `<1` ceiling, set in `@softistx/shared-graphql` 3.0 on the owner's
decision, keeps a breaking 1.0 out until a release here raises it. `bun run nxgt:outdated` (`scripts/check-nxgt-versions.ts`, spec'd
beside it) lists every `@nxgt/*` devDependency of a package that is not a
sibling and whose locked version is behind npm's `latest`: exit 0 when all are
current, 1 when something is behind, 2 when the registry did not answer, which
is never read as "current". The `nxgt versions` workflow runs it every Monday
and on `workflow_dispatch`; something behind opens the issue *@nxgt/\*
devDependencies behind npm latest*, or updates the one open, and fails the run,
and a later run with nothing behind closes it. The bump is a pull request like
any other: the root `package.json`'s devDependency and `bun.lock` in one
commit, and the three packages' suites run. The check finds it through
`@softistx/security`'s own devDependency on it, since it reads `packages/*` and not
the root manifest. A lock bump changes nothing
published, and `changeset status` passes without a changeset when only the
root manifest moved. Not Dependabot: its Bun updater reads `bun.lock` up to
`lockfileVersion` 1, and this one, from Bun 1.4.2, is 2.

The peer ranges themselves — `>=0.1.0 <1` since the owner set the ceiling —
are the owner's decision and are not moved by a lock bump.

### Publishing needs a granular access token, and you cannot tell by looking

npm no longer accepts a classic token for publishing, whatever the account's
2FA setting. The failure is explicit:

```
403 Forbidden — Two-factor authentication or granular access token with
bypass 2fa enabled is required to publish packages.
```

Publishing to GitHub Packages (the second target) needs `packages: write`: the release job's own
`GITHUB_TOKEN` carries it. (The npm two-factor notes below are history from
the npmjs era.)

**There is no read-only probe that classifies a token.** An earlier version of
this file claimed `GET /-/npm/v1/tokens` answers `200` for a classic token and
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
searching for `@nxgt/…` finds nothing on a first release — none are published
yet — so the token is issued covering zero packages, and every publish 404s in
a way that reads like a missing package. Pick **All packages**, or add the
`@nxgt` **scope** entry.

**Check which token you are actually sending.** `~/.npmrc` and `$NPM_TOKEN` can
hold different values, one of them stale, and the publish path reads the
environment through `bunfig.toml`. Compare them by hash before concluding
anything about permissions — never by printing them:

```sh
printf %s "$NPM_TOKEN" | sha256sum | cut -c1-12
```

An hour went into "the token has no scope" when the truth was that the two
files disagreed and the dead one was being read. Note also that a `.npmrc`
written as `_authToken=$NPM_TOKEN` is expanded by **Bun** but not by **npm**,
which needs `${NPM_TOKEN}` — so the same file can work for `bun publish` and
401 for every `npm` command.

### The release PR opens itself — since 2026-09-06

`changesets/action` versions the packages, pushes `changeset-release/develop`
and opens the "Version packages" pull request. Merging *that* publishes and
tags. Nobody has to open it.

It used to fail there:

```
HttpError: GitHub Actions is not permitted to create or approve pull requests.
```

Two switches carry that message, both named *Settings → Actions → General →
Workflow permissions*, and both had to be turned on — the **organisation** one
on `softistx`, and the **repository** one on `nxgt-core`. Each needs *Read and
write permissions* as well as the *"Allow GitHub Actions to create and approve
pull requests"* checkbox: the action pushes the branch before it opens the PR,
so the checkbox alone is not enough.

If the error comes back, read the repository's state rather than guessing which
of the two moved:

```bash
gh api /repos/softistx/nxgt-core/actions/permissions/workflow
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

### `bun publish`, not `changeset publish`

`changeset version` does the versioning and the changelogs — pure bookkeeping,
it touches no registry, and it stays. But `changeset publish` shells out to
**npm**, which would publish with a different package manager than the one
everything here is built and verified against.

So `scripts/publish.ts` does it: dependency order, skips any version already on
the registry, and `bun publish` for the rest. `changesets/action@v2` no longer
parses `New tag:` from stdout; it reads NDJSON events from the file in
`$CHANGESETS_OUTPUT` (`{"type":"git-tag","tag":"<name>@<v>","packageName":"<name>"}`).
The script writes those, creates the local git tag, and still prints `New tag:`
so a leftover `@v1` runner is not silently broken. Do not drop the file write
— without it the packages land on the registry and GitHub releases never appear.

### Why a private registry and not npmjs

Since 2026-11-14 the private registry is npm.softistx.com; GitHub Packages stays a second target for 30 days. The text below tells the GitHub Packages history.

Moved on 2026-11-05 (owner): the packages are private and live under the
`@softistx` scope, which GitHub Packages ties to the repository owner's login.
The cost is a token to install, in every CI job and every Docker build (a
BuildKit secret, never a build arg). Before this move they were `@nxgt/*` on the
public npmjs; those names get no new version.

### A package can opt in to npm as well — CI only

No @softistx package opts in: the owner decided on 2026-11-12 that @softistx stays private (npm.softistx.com, plus GitHub Packages for 30 days); only @alxia publishes to npm.

A package whose `package.json` carries `"nxgt": { "npm": true }` (none today)
is published to the public npm registry **in
addition to** the private registries, never instead: every consumer's
`bunfig.toml` maps `@softistx` to npm.softistx.com, so a version on npm alone
would 404 for all of them. Its source `publishConfig` stays the
npm.softistx.com pair that
`accessProblems` requires; `release.yml`, or the local `scripts/publish.ts`
while workflows are off, publishes it there with the others.

The npm side runs only in `.github/workflows/publish.yml`, on a pushed tag
(`v*`, `**@*`), a published release or `workflow_dispatch`, with the
organisation secret `NPM_TOKEN` (no `environment:`, no repository secret).
There is no npm token on a laptop: never try a local npm publish. The
workflow builds, runs `verify:artifacts`, runs
`bun run scripts/publish.ts --registry npm`, then installs each opted-in
version from npm in a scratch directory with no token and no GitHub
registry, and imports it. `scripts/publish-npm.ts` packs the package, stages
the tarball with `publishConfig` rewritten to npm and `public` and a
`bunfig.toml` mapping the scope to npm with `$NPM_TOKEN`, and skips a version
npm already serves (`GET /<name>/<version>`: 404 publishes, 200 skips,
anything else throws), and a version npm.softistx.com does not have yet
(`isPublished`), so a `workflow_dispatch` on an unmerged branch never reaches
npm first. npm's republish refusal (`EPUBLISHCONFLICT`, "cannot publish over
the previously published version") is a skip; a 5xx still fails. It creates
no tag: the tag is what started it.

**The release order while workflows are off** (only `publish.yml` may run):

1. `bunx changeset version` locally, on a branch off an up-to-date `develop`;
   its Version PR is merged.
2. From an up-to-date `develop`,
   `GITHUB_TOKEN=$(gh auth token) bun run changeset:publish` (build,
   `verify:artifacts`, then `scripts/publish.ts`) publishes every
   new version to GitHub Packages and creates one annotated tag
   `<pkg>@<ver>` per version it published.
3. Push each tag on its own: `git push origin @softistx/security@<ver>`
   first, then the other tags one push each
   (`for t in <pkg>@<ver> ...; do git push origin "$t"; done`). GitHub fires
   no push event at all when more than 3 tags are pushed at once, so a bulk
   push (or `--follow-tags`) starts no `publish.yml`. Do not count on
   `git push --follow-tags` either: it pushes only the annotated tags
   reachable from what it pushes, so a tag can stay on the laptop.
4. Each pushed tag starts `publish.yml`, which publishes the opted-in
   versions to npm.
5. Check each version on npm (`npm view <pkg>@<ver> version`).

Until 2026-11-12 `scripts/publish.ts` made lightweight tags, which
`--follow-tags` never pushes and `changeset tag` skips (it sees the tag
already there), so a `git push --follow-tags` pushed nothing and npm got no
release; `scripts/publish.spec.ts` now pins the annotated tag.

`verify-artifacts` (`scripts/artifacts/npm.ts`) refuses an opted-in package
that lists an `@softistx/*` in `dependencies` or `peerDependencies`, optional
peers included: a consumer installing from npm cannot reach GitHub Packages.
Publish that dependency to npm first, or drop it.

### An asset is only shipped if it is outside `dist`

`bun build` bundles code. Nothing else lands in `dist`, so a `.graphqls`, a
YAML file or a font that only exists under `src/` is simply absent from the
tarball — and inside this workspace nothing notices, because `@softistx/*` resolves
to `src/`. `@softistx/shared-graphql` published its resolvers without the SDL they
resolve for two releases; the first consumer to install it from the registry
died on `Unknown type: "Void"`.

Assets live in their own top-level directory, named in `files`: `graphql/` for
`@softistx/shared-graphql`, `openapi/` for `@softistx/shared-openapi`.

A path a consumer globs must resolve against the **package root**, not against
a fixed depth from the calling file: the bundle is `dist/index.js`, the source
is `src/utils/schema.utils.ts`, and no single relative path serves both. See
`SHARED_SCHEMA_PATH`, which walks up to the nearest `package.json`.

### A shipped directive is not a composed directive

`@permission` is declared in
`graphql/directives/permission.graphqls`, inside the
`graphql/**/*.graphqls` glob `SHARED_SCHEMA_PATH` already exposes — not in
`SHARED_TYPE_DEFS`. That is the difference between a subgraph seeing it and
not: `health` and `platform` build through `buildSubgraphSchema` and never load
`SHARED_TYPE_DEFS`, so a declaration put there would be invisible to exactly
the schemas most likely to want it next.

Shipping the SDL is enough for a **standalone** Yoga schema. It is **not**
enough for a subgraph that federation composes. The day `@permission` is used
in `health` or `platform`, rover needs both:

- `@composeDirective(name: "@permission")` in that subgraph, and
- the directive named in the subgraph's own `@link` import list.

Without them the composition **drops it silently** — the supergraph SDL comes
out valid, the field loses its check, and nothing fails. Nobody is doing this
today; `apps/supergraph/supergraph.yaml` composes only those two subgraphs and
neither carries a `@permission`. Read this before the first one does.

`@authenticated` goes the other way: federation owns that name, with no
argument, and a subgraph imports federation's declaration. So the `type:`
form (`AUTHENTICATED_DIRECTIVE_SDL`) lives in `SHARED_TYPE_DEFS` and not in
`graphql/`, `FEDERATION_DIRECTIVES` keeps federation's shape, and
`applyAuthenticated` reads a declaration without `type` as "any caller".

### A caller is never read from what the client writes alone

`useAuth()` and `extractJwtPlugin()` read the caller from the GraphQL
request's `extensions` — the body, which the client writes. Up to
`@softistx/shared-graphql` 2.x they did so unconditionally, and a client that
reached a subgraph directly could name itself anyone. Since 3.0 they read it
only for a request `trustedGateway` vouches for (`gatewaySecret`: a shared
secret, constant-time, 16 characters at least), and throw at construction
without one. Do not add a default that trusts the body, nor a
`trustedGateway` that always answers `true`: the specs send forged
`extensions` to a Yoga server through `yoga.fetch` and to an `ApolloServer`
through `executeOperation` (with a hand-built `HeaderMap`) to hold this.

`@softistx/shared-hono` had the same flaw in headers: `currentUser()` built the
caller from the `X-User-*` headers of any request, and `oryAuth()` did too
whenever `NODE_ENV` was `test`. Since 4.0 `currentUser()` takes the same
`trustedGateway` and throws without one; `oryAuth(ory, { trustedGateway })`
reads a route spec's mock headers only with it **and** under `NODE_ENV=test`;
`principalFromMockHeaders` needs it. A request without the proof is ignored,
not refused, as in shared-graphql. The specs send forged headers through
`app.request` — with no secret, a wrong one and a prefix of it — and assert
that `secured()` answers 401. The `X-User-*` reader itself
(`principalFromUserHeaders` in `middlewares/gateway-trust.ts`) is not
exported, so no caller can reach it without passing the trust first.

**One definition, in `@softistx/security/gateway`.** `gatewaySecret`,
`GATEWAY_SECRET_HEADER`, `requireGatewayTrust`, `assertGatewaySecret` and the
`GatewayTrust` types live there. Both packages re-export `gatewaySecret`,
`GATEWAY_SECRET_HEADER` and the types — `security` sits below both in
the layering, so the dependency points the right way, and the subpath imports
nothing. Each package also exports a `requireGatewayTrust(options, caller)`
of its own — security's name with a different signature, on purpose: it is
the one a middleware author calls — which words the error for its own source
(`the request's extensions`, `the X-User-* headers`) and its own alternative
(`useOryAuth(ory)`, `oryAuth(ory)`).
Change the proof there, never in one package.

### Siblings are depended on by range — `workspace:^`, never `workspace:*`

`workspace:*` publishes as the **exact** version. That is not a cosmetic
difference: `@softistx/shared-hono@1.0.2` went out demanding
`@softistx/shared-mongo@1.0.0`, while the consuming app's own `^1.0.0` resolved to
`1.1.0`. Bun's isolated linker is right to install both — and both register the
`Audit` and `Migration` Mongoose models, so the second one throws
`OverwriteModelError`. It cost 52 failing specs in nxgt-federation, and
the consumer monorepo had been carrying two copies of `@softistx/shared-mongo` since its
first install without anyone noticing.

`workspace:^` publishes as `^1.0.0`, which dedupes. `verify-artifacts.ts` fails
the build on an exact sibling pin, so a new package cannot reintroduce it.

**And the range is substituted from `bun.lock`, not from the sibling's
`package.json`.** `changeset version` rewrites every manifest and leaves the
lockfile untouched, so a publish that follows it directly ships yesterday's
numbers: `@softistx/shared-graphql@2.0.0` and `@softistx/shared-hono@3.0.0` went to the
registry asking for `@softistx/security@^3.2.1` while their `dist` imported the
4.0.0 API. Every range was a well-formed caret, the install succeeded and the
types checked — and the consumer got both majors, the 3.2.1 copy still reaching
`stx-sdk/ory`, so `OryUnavailable` crossed a class boundary and an Ory outage
answered 500 instead of 503.

`changeset:version` is therefore `changeset version && bun install`, and the
**updated `bun.lock` belongs in the Version Packages PR**. `verify-artifacts.ts`
fails any tarball whose sibling range is not exactly the one its `workspace:`
spec produces beside the sibling's version in the workspace (`siblings.ts`), which
is the check that would have caught it, and a stale lock within one minor too.

### `typescript` is a peer, 6 or 7, widened together

Every package declares `typescript: ^6.0.3 || ^7.0.0`, and the fourteen
ranges move together. Two packages arrived from `nxgt-federation` on
`~7.0.2` while the others said `^6.0.3`: two ranges with no version in common,
so a consumer installing the set got a peer conflict. `scripts/newest-peers.ts`
fails when the packages disagree on a peer's newest end (`The packages
disagree on the newest typescript`), so a range widened in one package alone
turns the "Newest peers" job red before it reaches a consumer.

**TypeScript 7's npm package ships no compiler API.** Its `.` export is
`lib/version.cjs` — `version`, `versionMajorMinor` and nothing else
(measured on 7.0.2); `tsc` is a native binary behind `bin/tsc`. Anything that
calls `ts.factory`, `ts.SyntaxKind` or `ts.createProgram` needs 6.
`openapi-typescript` 7.13 and `@hey-api/openapi-ts` 0.99 read that API at
module scope, so under 7 merely importing either throws; up to 2.0.x
`@softistx/shared-openapi` did the same itself, with a module-scope
`ts.factory.createTypeReferenceNode(...)`. Since 2.1.0 it loads `typescript`
and both tools only when a codegen helper runs (`src/compiler-api.ts`): the
package imports under 6 and 7 alike, and a helper that cannot run under 7
throws with the fix (run the codegen where `typescript` resolves to 6). No
other package touches `typescript` at runtime: `grep -rlE "['\"]typescript['\"]"
packages/*/src` finds only shared-openapi's files. Two rules keep it that way:

- **Never touch `ts.*` at module scope in a shipped file.** Load the compiler
  API when the code that needs it runs, and say what is missing when it is.
- **Type compiler-API use structurally**, as `CompilerApi` in
  `compiler-api.ts` does, not as `typeof import('typescript')`, whose types
  under 7 declare no compiler API — so the source typechecks under both.

Measured under 7.0.2 when the ranges widened (2026-10-10), by the "Newest
peers" flow run locally: `build.ts`'s `tsc --emitDeclarationOnly` emits all
thirteen packages, the same files as 6 (members and unions reordered, a type
named through its source import, never a TS2883); `typecheck`, the package
suites and `verify:artifacts` pass; every subpath imports under Bun, and under
Node the same 28 of 37 as with 6 (the other nine reach `'bun'`); a consumer's
tsc 7 resolves every subpath's declarations. Left to Bun, `verify:artifacts`'
probe would take the newest `typescript` the peers allow, 7 in both CI jobs;
it installs the root `devDependencies` range instead (`workspaceTypeScript`
in `scripts/artifacts/install.ts`), so the fixture emit runs tsc 6 in the main
job and tsc 7 in "Newest peers", which rewrites that range.

**The repository itself builds on 6**: the root `devDependencies` and
`overrides` stay `~6.0.3`, so the lockfile job runs 6, where `vue-tsc` checks
`@softistx/i18n-vue`'s templates and shared-openapi's codegen suite generates for
real. `vue-tsc` 3 needs the compiler API and dies under 7, so
`packages/i18n-vue/test/vue-tsc.ts` runs `tsc` with the same arguments where
`typescript` is 7 and says the `.vue` files went unchecked. The "Newest
peers" job rewrites both root fields to `^7.0.0` and runs everything else on
7, codegen's TS 7 branch included. Raising the root to 7 waits for `vue-tsc`
to run on it.

**`bun check` does not replace tsc here.** Bun 1.4.3's built-in checker
(there is no `bun tsc`) reported the same result as `tsc --noEmit` on all
thirteen packages after a build, and the same five planted errors at the same
positions (TS2322, TS2578, TS7006, TS2305, TS2339), about eight times faster
(1.8 s against 13.9 s in total, measured 2026-10-14). Three things keep tsc:
`bun check` checks with the TypeScript 6.0.3 Bun embeds, not the
`typescript` the workspace installs, so the "Newest peers" job would check 6
while claiming 7, and the fourteen packages' peer
`typescript: ^6.0.3 || ^7.0.0` would go untested at its newest end; it emits
no declarations, so `build.ts`'s `tsc --emitDeclarationOnly` stays; and at
the root, `bun check` runs the `check` script (Biome) instead. `vue-tsc`
keeps the `.vue` checks either way.

### The issues a release fixed are closed by a job of their own

After `release` publishes, the `close-issues` job of `.github/workflows/release.yml`
runs `scripts/close-released-issues.ts`: it comments on, labels `released` and
closes the issues the published versions fix (nxgt-issues). It is a job of its
own so that `issues: write` reaches that job alone (`contents: read` +
`pull-requests: read` (the script runs `gh pr view` and `gh pr list`; a job-level
block leaves unlisted scopes at none) + `issues: write`; the workflow level keeps `contents: write` and `pull-requests:
write`), not the job that holds the publish token (the job's own `GITHUB_TOKEN`, with `packages: write`). `needs: release`; the release job
passes `published` and `published-packages` as job outputs; `if: ${{ !cancelled()
&& needs.release.outputs.published == 'true' }}` runs it even when the release job
failed after publishing; the step is `continue-on-error`, because the packages are
on npm by then and a failure here must not turn the release red. Redo it by hand
with `issues.ts released <package>@<version>` (nxgt-issues, from a checkout;
idempotent).

## Releasing, and what it means for a consumer

Changesets, independent versions. `bun changeset` describes a change; merging to
`develop` opens a "Version packages" PR; merging that PR publishes to npm.softistx.com and GitHub Packages
(private).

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
  package whose `publishConfig` is not `{ registry: "https://npm.softistx.com",
  access: "restricted" }` (`bun publish` never reads the changeset config's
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

### Every package is MIT, and ships its own `LICENSE`

The root `LICENSE` is MIT, and each `packages/*/` holds a copy, named in
`files`: npm ships only the `LICENSE` in the package's own directory, never
the root's. A new package copies it and declares `"license": "MIT"`. Change
the copies together. `@nxgt/material` is the exception the licence is about,
and it is not a package of this repository.

### Bins and optional peers

`@nxgt/openapi-codegen` was the first package here with a `bin` and with
optional peers; it now lives in `softistx/nxgt-http`. Today `@softistx/env`
carries the one bin, and `@softistx/security` (`@nxgt/ory-sdk`) and
`@softistx/i18n-vue` (`vite`, `nuxt`, `@nuxt/kit`) the optional peers. Both
checks run on the artifact, not the source:

- **A bin runs as a file.** `build.ts` refuses a `bin` target that is missing
  or lacks its `#!` line, and marks each one executable; `verify:artifacts`
  then runs every declared bin with `--help` from `node_modules/.bin`, and
  fails on a non-zero exit.
- **An optional peer is installed on purpose.** A consumer gets one only by
  asking for it, so `verify:artifacts` adds every optional peer that is on
  the registry to its probe project. A subpath that needs one therefore
  loads because the peer was requested, not because another package's peer
  happened to hoist it. Code that needs an optional peer must import it
  only on the path that uses it (codegen's `lint` imported
  `@redocly/openapi-core` dynamically), so the rest of the package loads
  without it. `@softistx/i18n-vue` does it by subpath instead: only `/vite` and
  `/nuxt` import an optional peer, and its main entry never imports them.

Publishing goes through **`bun publish`**, never `npm publish` — Bun is the
package manager for this repo, and `bun pm pack` is what rewrites `workspace:*`
into a real version. `npm` is only ever used to write a credential into
`~/.npmrc`, which is where Bun reads it from.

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

## Deliberate duplication — do not "clean this up"

Reconciling the two forks kept both behaviours wherever they genuinely differed,
because none of the severe conflicts was covered by a test on either side and
picking a winner would have silently changed production behaviour in one repo.
The following pairs exist on purpose:

| Both kept | Why |
| --- | --- |
| `scripts/newest-peers.ts` and its spec, with the "Newest peers" job in `ci.yml` | nxgt-data's copy (alxia's before it; nxgt-http and nxgt-telemetry have it too), not shared: each repository releases on its own. This copy adds `UNINSTALLED` and a spec for it; the other lines are byte for byte. Change every copy the reason applies to |
| `scripts/seaweedfs.ts` and its spec, with the "Start SeaweedFS" steps in `ci.yml` | nxgt-data's copy, not shared (this repo's tsconfig forbids `process.env.WEED_BIN`, so those lines read `process.env['WEED_BIN']`; the rest is byte for byte): each repository releases on its own. It only fetches the `weed` binary (cached under `.cache/seaweedfs`, CI keys on this file's hash); nxgt-data's specs start a gateway per file, here CI starts one on 8333 for `shared-storage`. The workflow steps are this repository's own. Raise `SEAWEEDFS_VERSION` in every copy |
| `plugins/{nxgt-autonomy,nxgt-crew,nxgt-economy,nxgt-docs,nxgt-issues}/scripts/lib/hook.ts` | the shell each plugin's hooks run in — read the event from stdin, run, print at most one JSON object, exit 0 whatever happens — copied, not shared: each plugin installs on its own and cannot import from another. The copies differ in what is plugin-specific (the event fields read, the opt-out variable, the failure message; nxgt-docs fails silent where the others print a `systemMessage`; nxgt-issues keeps `disabled` in the file, as nxgt-crew does, where nxgt-autonomy imports it from `mandate.ts`). Change every copy the reason applies to |
| `plugins/nxgt-issues/scripts/lib/crew-registry.ts` and nxgt-crew's `store.ts`, `record.ts`, `settings.ts`, `liveness.ts`, `system.ts` | a minimal read-only copy of nxgt-crew's registry reader (`crewHome`, `readAll` from `store.ts`), its record check (`isRecord` from `record.ts`), its knobs (`NXGT_CREW_STALE_MINUTES` / `NXGT_CREW_IDLE_HOURS` from `settings.ts`), its liveness rule (`liveness.ts`) and its pid probe (`probePid` from `system.ts`), so `issues.ts sessions` names the live sessions that depend on a package without requiring nxgt-crew (owner decision: nxgt-crew stays out of nxgt-base). The record check is looser on purpose: it checks only the fields `sessions` reads, so a record nxgt-crew grows stays readable. It never writes and skips the Linux start-time check. A change to the registry's location, record shape or liveness rule in nxgt-crew must be followed here |
| `plugins/nxgt-issues/scripts/release/close-released-issues.ts`, `close-released-issues-lib.ts`, `close-released-issues-git.ts` and the spec, copied byte for byte (all four) into each library repository's `scripts/` (nxgt-data, nxgt-http, nxgt-telemetry, nxgt-janus, nxgt-mail, … and nxgt-core's own at `scripts/`, which the `close-issues` job of `.github/workflows/release.yml` runs after the release job, through its output `published-packages`, hyphenated in `@v2`; `scripts/close-released-issues-copy.spec.ts` lists both folders by glob and fails when a copy differs by one byte or exists on one side only), and `plugins/nxgt-issues/scripts/lib/release.ts`, `release-prs.ts`, `release-pr-info.ts`, `release-git.ts`, `release-github.ts` and `release-command.ts` | the release step that comments, labels `released` and closes the issues a published version fixes. The script stands alone (only `gh`; the three files import each other by relative path and nothing from the plugin, since they are copied where the plugin does not exist), so it re-implements on purpose the discovery and per-issue logic the lib runs behind `issues.ts released` through the plugin's runner (the session fallback, which also builds the notification list the script cannot). Each has its own spec, and `lib/release-script-comment.spec.ts` runs the script's real "Fixed in" comment through `fixedComment` and `releaseFix`. The script is the canonical copy: change it here first, then every repository's copy; a change to the "Fixed in" comment or its hidden marker (`issue-body.ts` `fixedComment`, which `context.ts` `releaseFix` parses) must be followed in both. **Same rules in both:** label, close, then comment (the marker last); at most one "Fixed in" comment ever (any trusted fixed marker means done); a root package (`.`, tags `v1.2.3` or `name@1.2.3`); an integration PR of a reused `feat/*` branch that shipped before is dropped (`git merge-base --is-ancestor` against the previous tag, else older than the slice by `mergedAt`); a CHANGELOG-listed slice that did not touch the package still leads to its integration PR. **Differences kept on purpose:** the script reads the CHANGELOG and ranges the log up to `HEAD` (the release commit in CI), where the lib reads the tag and needs it locally; the script collects the issues of all published packages before posting and names the package the issue's `## Versions` section lists (else the lowest rank, else the first), where the lib handles one package per call; the script tells the packages from its own `packages/*` and root manifests, the lib from `manifestsOf`; the skip note's wording differs; the lib decides from `siblings` (the checkout's other manifests, the root left out unless the root is the released package) and `commitTouches`, the script from the published set plus the same touch check on each unpublished sibling; either skips an issue only when the sibling's run will surely handle it: the fix is rank 0 (the PR's own closing references name the issue), that PR touched the sibling's folder, it adds a `.changeset/*.md` naming the sibling (`git diff --diff-filter=A` and `git show` at the merge commit), and the sibling has an earlier tag in the clone (`hasTags`), so its run can read the first-parent log; when git cannot say it handles the issue. Both look up the integration PR of a CHANGELOG-listed slice that did not touch the package and read its own issues at rank 0 when that merge touched the package. Three smaller rules are copies of one rule each: the keyword stripping (`withoutQuoted` in `refs.ts`, `unquoted` in the lib file), the changeset frontmatter parser (`changesetNames`, again in the git file) and the `## Versions` parser (`versionNames` in `issue-body.ts`, again in the lib file; fenced blocks stripped) |
| the `issues.ts` lookup (the `jq` over `installed_plugins.json`, honouring `CLAUDE_CONFIG_DIR`, falling back to the checkout's own `plugins/nxgt-issues/scripts/issues.ts`) in `plugins/nxgt-issues/README.md` ("The CLI"), `plugins/nxgt-autonomy/agents/queue-refiller.md`, `plugins/nxgt-autonomy/agents/work-queue-auditor.md` and `plugins/nxgt-package/skills/release-a-package-change/SKILL.md` | one lookup, written where the agent or skill that needs it reads it: a plugin cannot import from another, and a guess in the plugin cache finds old versions. The README holds the canonical text; change every copy together. Each copy runs the CLI as `bun --no-env-file --config="${issues%/scripts/issues.ts}/bunfig.toml" "$issues" …`, so a repository's `bunfig.toml` and `.env` are never loaded; `plugins/nxgt-issues/scripts/skills.spec.ts` fails on a copy without it |
| the policy refusal brand, `POLICY_REFUSAL` in `shared-exceptions/src/policy-refusal.ts` and `POLICY_REFUSAL_BRAND` in `security/src/policy/refusal.ts`, both `Symbol.for('@softistx/security/policy-refusal')` | `@softistx/security` depends on no `@softistx/*` package (it also publishes to npm, where none of them is), so it cannot import the shared one, and the shared handlers must not import `security`. A registered symbol is the same value in both. `shared-exceptions/src/policy-refusal.spec.ts` pins the shared check; `security/src/integrations/hono/policy-refusal.spec.ts` (with a copy of `isPolicyRefusal`) and `security/src/policy/graphql/refusal.spec.ts` pin the brand on what the guards throw; `shared-graphql/src/utils/errors/security-refusal.spec.ts` runs a real `applyGraphqlPolicy` refusal through both. Change both strings together, or neither recognises the other |
| `paginate` (offset) and `paginateCursor` (Relay) | the consumer monorepo pages by offset, federation by cursor; same name, incompatible signatures |
| `Principal` and `TokenPrincipal` | gateway-header shape vs JWT-claims shape — two different models of "the authenticated caller" |
| the REST filter helpers and the GraphQL filter DSL | two filter philosophies that shared a filename and two function names |
| `objectIdFromString` and `toObjectId` | the same conversion under two names; one aliases the other |
| `honoLanguageSource` in `shared-hono/src/i18n/language.ts` and its copy in `shared-graphql/src/integrations/hono.ts` | `@softistx/i18n` knows no server since 2.0: each Hono integration registers the request's language. `shared-graphql` does not depend on `shared-hono`, and an app may serve Yoga without it. Change both together |
| The ICU argument walk in `i18n/src/parse.ts` (`parseMessage`) and in `i18n-vue/src/core/catalogues.ts` | `@softistx/i18n-vue` depends on no `@nxgt` package, and its walk maps each kind to the TypeScript type `t()` takes, where `parseMessage` reports the ICU kind as written. Both parse with `@formatjs/icu-messageformat-parser`; a parser change is checked in both |

Converging each pair onto one implementation is real work with real decisions
in it. It is not a tidy-up, and it is not this repository's to do unasked.

## Conventions

Inherited from both monorepos and unchanged:

- **Mongoose is imported from `@softistx/shared-mongo`**, never directly from
  `mongoose`, in every package above it in the layering. `shared` is the one
  exception: it declares `mongoose` directly and is the layer `shared-mongo`
  builds on.
- Biome for formatting and linting: tabs, single quotes. `bun biome check
  --write` before committing. In a `.vue` file Biome reads the `<script>` and
  not the `<template>`, so it reports a binding used only in the template as
  unused: `biome.json` turns `noUnusedVariables` and `noUnusedImports` off for
  `**/*.vue`, and `vue-tsc` is what checks them.

Established here, and applying to all four repositories:

- **A plugin skill pre-approves only read subcommands** (`allowed-tools` as the
  exact command plus `<command> *`, never `cmd*` or a bare `*`): a subcommand
  that writes to GitHub keeps its permission prompt, and the CLI refuses any
  flag it does not know, so a pre-approved pattern cannot reach a write
  (`nxgt-issues`: `release-plan` previews, `released` writes).

- **A script is a TypeScript file run by Bun, using Bun Shell — not a `.sh`.**
  `scripts/publish.ts` and `scripts/verify-artifacts.ts` are the references:
  `$` gives you the pipes and globs that made shell worth using, and everything
  around them is a typed language with real arrays, real errors and a stack
  trace. Repository chores are full of data — manifests, versions, tarball
  contents, registry answers — and bash is the wrong language for data. The
  skill is `write-a-repo-script`.
- **A published schema is a promise, and the runtime has to keep it.**
  `@softistx/shared-openapi` shipped a `sort` on the generic `SearchRequest`, plus
  `SortField` / `SortOrder` / `SortDirection`, for a paginator that has never
  read `sort` — `cursorPaginate` orders by `_id`, because the cursor *is* the
  `_id`. Twenty-three endpoints in the consumer monorepo documented sorting and discarded it, and
  no build, lint or test could see it: the parameter type-checked, validated,
  and went nowhere. When you add a field to a shared schema, follow it to the
  code that consumes it in the same change, or do not add it.
- **A package's `README.md` is its page on the registry.** It is published, and it is
  read by someone who has never seen this repository and does not know the
  private applications that consume it. Organize by section, each with a
  concise copy-paste example; never name a private app, a private monorepo,
  or an internal name for the set of applications there (see the rule on
  private names above). The long version
  is the package's `docs/` folder, named in `files` — `env`, `i18n-vue`, `shared-graphql` and `shared-hono` have one;
  the `nxgt-docs` agents write it: guide pages with the
  detail and an example for each point, `troubleshooting.md` headed by the
  exact error a consumer sees, and `roadmap.md`, with no dates. The bar is
  `keep-docs-current`. Ten of the twelve shipped `bun init` boilerplate
  until 2026-09-06, five of those under the wrong package name.

## Known state

`bun run test` was **989 pass, 4 skip, 0 fail** on 2026-10-06 with MongoDB
and an S3 up: 862 in the packages (the 4 skips are `shared-hono`'s;
`shared-storage` runs its 6 against the S3 and reports 0 pass 0 fail
without one; `i18n-vue`'s 115 include a real `nuxt build`), then 127 in
`scripts/`. Since then (2026-10-11, without MongoDB or S3): `scripts/` is 191,
and `shared-openapi` has its first suite, 5 tests and 2 skipped (its TypeScript
7 half runs in Newest peers); re-measure the total with both up. Without an S3 the storage suites skip. Treat any failure as yours.

That is `bun run --filter '*' test` — **one process per package**, not one
`bun test` for the whole workspace. Running the packages together in one
process produced 6 failures and 3 errors, and not one of them belonged to the
test that reported it:

| symptom | actual cause |
| --- | --- |
| `crypto.subtle.generateKey is not a function` in `shared-hono` | another file's mock still installed on the global |
| `OverwriteModelError: Cannot overwrite 'Migration'` | the model module evaluated twice in one process |
| `MONGODB_URI is required` | `--env-file=.env.test` lives in the package's own `test` script, which the root run never invoked |
| 6 × `shared-storage` | no S3 configured, plus a fixture path resolved against the working directory |

So each package with specs carries `"test": "bun test src"`, `shared-mongo`
keeps its `--env-file=.env.test`, the `Migration` model reuses an already
compiled one, the S3 suites skip themselves unless all four `S3_*`
variables are set, and `shared-mongo`'s Mongo-backed suites skip themselves
(`describe.skipIf(!hasMongoHost())`, from `src/test/has-mongo-host.ts`) when
`MONGODB_URI` has no host — infrastructure that is absent is not a failing
test. Only an absent host skips: a host whose database name does not end in
`-test` is still refused by `clearDatabase`, loudly.

Then `bun test ./scripts/` runs the repository scripts' own specs, which no
package's run reaches. The `./` and the trailing slash matter: a bare
`bun test scripts` is a substring filter, and on 2026-09-27 it ran 254 tests
across 30 files, every plugin spec under a `scripts/` folder included.

CI starts a single-node MongoDB **replica set** (the migration suite asserts on
transactions) and passes `MONGODB_URI` in the environment, which beats
`--env-file`. CI also starts a SeaweedFS S3 gateway (`scripts/seaweedfs.ts` fetches the binary) and passes the four `S3_*` variables on the same step, so `shared-storage`'s suites run there; a local run with no S3 still skips them.

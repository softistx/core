# Verifying the built artifacts

## A build that exits 0 is not evidence the artifact loads

Neither defect of `docs/agents/build.md` was visible to `bun run build`, `bun typecheck` or `biome`.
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
fields, `siblings.ts` its sibling ranges against the workspace's `workspace:` specs, `registry.ts` asks npm, then `stale.ts`, `install.ts`, `load.ts`,
`browser.ts` (the `browser` condition, which only this repository has),
`classes.ts`, `imports.ts` (served by `declarations.ts`), `types.ts` (served by `resolve-types.ts`) and `emit.ts`. The split follows nxgt-janus's copy module for module, as
nxgt-data's and nxgt-http's do, so a check added to one copy is a check to
port to the others. One check is not yet in all the others: `install.ts`'s `workspaceTypeScript` pin (the probe installs the root `typescript` range, so the lockfile job emits fixtures with tsc 6 and "Newest peers" with tsc 7) is here, in nxgt-janus and in nxgt-http (its PR #138); nxgt-data has not got it yet, and it is to port. All four hold the same three checks, each described
below: the test-code check, the unbuilt-package guard and `missingFiles`, whose
spec holds that a `files` entry `dis` is not covered by `dist/`. `browser.ts`
is this copy's alone. `imports.ts`, `declarations.ts` and their specs are
byte copies of nxgt-data's (softistx/nxgt-data#192), as in nxgt-janus, nxgt-http, nxgt-telemetry and nxgt-di, while
`accessProblems` in `manifest.ts` follows nxgt-data's npmjs version
(the `{registry: "https://registry.npmjs.org", access: "public"}` pair, no `private: true`), with this file's bracket access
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

Then it reads each `.d.ts` import's types (`types.ts`, with `resolve-types.ts`): every package a built declaration file names must resolve types for a consumer, either its own or an `@types` package (`@scope/x` → `@types/scope__x`) in `dependencies`, `peerDependencies` or `optionalDependencies`, found in the install by Node's lookup (`<package>: dist/<file> imports "<specifier>", which ships no types, and @types/<name> is not declared`). Its own types are read for the import's subpath, close to how tsc under `bundler`, Bun's resolution, reads them, not by tsc itself: with `exports`, only that subpath's entry counts (the exact key, then the longest `*` pattern, the longer key at a tie), and in it only the conditions tsc matches there (`import`, `types`, `types@…` and `default`, in order, stopping at a `null`), never `node`, which only `node16` adds, nor `require` or `browser`. A target passes as a declaration file or TypeScript source that is there, or with a declaration file beside it (`.d.mts` beside `.mjs`). yargs 18 types `./browser` alone, so `yargs` itself fails. Without `exports`, `types`, `typings`, `main` or an `index.d.ts`, an extensionless path read as `<path>.d.ts` or `<path>/index.d.ts`; a `typesVersions` there counts as typed unresolved, since its ranges match the consumer's TypeScript. An `@types` left in `devDependencies` passes everything else, since the workspace installs it, and gives a consumer TS7016, or a silent `any` under `skipLibCheck`: nxgt-core's `@softistx/shared` shipped that with `nodemailer` (softistx/core#194). The runtime's own (`bun`, `bun:*`, Node's built-ins, `/// <reference types="node" />`) is exempt: every package here targets Bun and lists `@types/bun` as a devDependency only, as in all five repositories, so the consumer's own `@types/bun` or `@types/node` supplies them, and an `@types/node` dependency would pin one on every consumer. A package the install does not hold (an optional peer on no registry) is printed as `skip`, not failed. Like `imports.ts`, it reads `.d.ts` files only, not a `.d.mts` or `.d.cts` a build emits.

Then it emits the declarations of each package's `test/declarations/*.ts`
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

Last, `consumer.ts` type-checks a consumer that imports every subpath of every
package, with `skipLibCheck: false`, under `nodenext` then `bundler`
(softistx/core#508). A diagnostic in one of our own packages fails; one in a
third party's declarations is counted and reported only.

It fails a `files` entry the tarball holds nothing under, with
`<package>: files lists <entry>, which the tarball does not hold — build it
first, or drop it from files` — npm skips such an entry without a word, and
six packages ship a folder beside `dist/` that only `files` names: `schema/`,
`graphql/` and `openapi/` in `security`, `shared-graphql` and
`shared-openapi`, and `docs/` in `env`, `i18n-vue`, `shared-graphql` and
`shared-hono`.

It refuses an `.aot.ts` file, which Bun's declaration build writes and
`build.ts` removes. It also fails a tarball that ships test code — a `*.spec.*`, a `*.test.*`, a
snapshot, or a `<subject>.fixtures.*` — with
`<package>: the tarball ships test code: <path>`. A plain `fixtures.*`
passes: the dotted prefix is what marks the fixtures specs share. The
build emits only what an entry point reaches, and no `src/`
holds any other kind, so no tarball holds any today; this check is what holds
that. `TEST_CODE` in `tarball.ts` and `NOT_A_BUILD_INPUT` in `stale.ts` name
the same files, so a spec's fixtures cannot make `dist/` stale either; a new
kind of test file belongs in both. And a package with no `dist/` stops it before packing with
`<package>: no dist/` and "Run `bun run build` first" — until 2026-09-27 it
crashed on a raw `ENOENT` instead, because on Bun 1.4.2 `Bun.Glob().scan`
throws on a missing `cwd`.

This is also the only check that exercises `files`, `exports` and the
`workspace:*` -> version rewrite that `bun pm pack` performs.

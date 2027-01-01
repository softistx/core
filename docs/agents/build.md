# The build and declarations

## The build, and why declarations are the hard part

Every package is built by the one `build.ts` at the root, which each package
invokes as `bun run ../../build.ts`. There is one script rather than one per
package because they differ only in their entry points. It produces two things:

- **JavaScript**, from `Bun.build` with `packages: 'external'`. A library must
  never bundle its dependencies. `mongoose` above all: its model registry is a
  process singleton, and `@softistx/shared-mongo` re-exports it, so a second copy
  in the graph means models registered against one connection and looked up on
  another.
- **Declarations**, from the same `Bun.build`, with `dts: true`: one `.d.ts`
  per source file an entry point reaches, its relative imports ending in
  `.js`, so a consumer resolves them under `nodenext` as well as `bundler`.
  `tsc --emitDeclarationOnly` wrote `from './x'`, which `nodenext` does not
  resolve (softistx/core#508). A source no entry point reaches emits nothing.
  `build.ts` refuses a written declaration with a relative import that has no
  extension, so a hand-written `.d.ts` writes `.js` itself.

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

## Nothing emitted declarations before this repository existed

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

**Hand-written `.d.ts` files are copied, not emitted.** The declaration build
writes nothing for them, so an ambient module augmentation would never reach `dist/`
and the type it declares would silently vanish for every consumer —
`shared-mongo`'s `types/pagination.d.ts`, which declares `Model.paginate`, is
the one that matters most. `build.ts` copies them, and **fails** if a copy
would overwrite something the build emitted: that means a `.d.ts` sits next to a
`.ts` of the same basename and the copy would replace a module's real API with
an ambient file. `shared-logging/src/logger.d.ts` was exactly that, a dead
duplicate of `src/types/hono.d.ts`, and it was deleted.

## `export * from` a dependency only works at an entry point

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

## The build must run before typecheck and tests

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

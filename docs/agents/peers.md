# Peer dependencies and bins

## `stx-sdk` is a declared peer, and what the 404 really was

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
the declaration build of that time could not emit past a missing module.

`@nxgt/material` and `@nxgt/map` are still on no registry and will stay there —
`@nxgt/material` for licence reasons, since it vendors Font Awesome Pro assets.
Anything here that comes to need them must declare them **optional**, or not at
all. Never as a required peer.

## graphql 17 is a tested peer, not a hoped-for one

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

## A new `@nxgt/ory-sdk` is found by a schedule, not by memory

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

## Bins and optional peers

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

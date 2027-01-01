# Layering and sibling ranges

## Layering

```
shared-logging   shared-openapi   shared-events   i18n   env   i18n-vue   dns   security   dedupe   (no internal dependencies)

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

## Siblings are depended on by range — `workspace:^`, never `workspace:*`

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

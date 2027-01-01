# Deliberate duplication

## Deliberate duplication — do not "clean this up"

Reconciling the two forks kept both behaviours wherever they genuinely differed,
because none of the severe conflicts was covered by a test on either side and
picking a winner would have silently changed production behaviour in one repo.
The following pairs exist on purpose:

| Both kept | Why |
| --- | --- |
| `scripts/newest-peers.ts` and its spec, with the "Newest peers" job in `ci.yml` | nxgt-data's copy (alxia's before it; nxgt-http and nxgt-telemetry have it too), not shared: each repository releases on its own. This copy adds `UNINSTALLED` and a spec for it; the other lines are byte for byte. Change every copy the reason applies to |
| `scripts/publish/retry.ts` and `retry.spec.ts` | byte copies of nxgt-data's (softistx/nxgt-data#461) and nxgt-janus's (softistx/nxgt-janus#1032): the retry of a transient npmjs failure, not shared since each repository releases on its own. A fix to one belongs in the others. `package.ts` wires it in; that file and `package.retry.spec.ts` follow each repository's own `package.ts` |
| `scripts/seaweedfs.ts` and its spec, with the "Start SeaweedFS" steps in `ci.yml` | nxgt-data's copy, not shared (this repo's tsconfig forbids `process.env.WEED_BIN`, so those lines read `process.env['WEED_BIN']`; the rest is byte for byte): each repository releases on its own. It only fetches the `weed` binary (cached under `.cache/seaweedfs`, CI keys on this file's hash); nxgt-data's specs start a gateway per file, here CI starts one on 8333 for `shared-storage`. The workflow steps are this repository's own. Raise `SEAWEEDFS_VERSION` in every copy |
| `scripts/close-released-issues.ts`, `close-released-issues-lib.ts`, `close-released-issues-git.ts` and `close-released-issues.spec.ts` | an ordinary byte copy, as in every library repository, of the canonical files in `softistx/plugins` at `plugins/nxgt-base/scripts/issues/release/` (moved there from this repository's `plugins/nxgt-base/` on 2026-11-20 with the rest of the plugins). The `close-issues` job of `.github/workflows/publish.yml` runs it after the publish job, through its output `published-packages`. The script stands alone (only `gh`; the files import each other by relative path), so it re-implements on purpose what the plugin's `issues.ts released` runs; the canonical file is changed in `softistx/plugins` first, then every repository's copy. This repository no longer compares the two folders (the plugin folder is not here). The rows about the plugin's hook shell and its `issues.ts` lookup moved to `softistx/plugins`' `AGENTS.md` with the plugins |
| the policy refusal brand, `POLICY_REFUSAL` in `shared-exceptions/src/policy-refusal.ts` and `POLICY_REFUSAL_BRAND` in `security/src/policy/refusal.ts`, both `Symbol.for('@softistx/security/policy-refusal')` | `@softistx/security` depends on no `@softistx/*` package (it is on npmjs, where none of them is), so it cannot import the shared one, and the shared handlers must not import `security`. A registered symbol is the same value in both. `shared-exceptions/src/policy-refusal.spec.ts` pins the shared check; `security/src/integrations/hono/policy-refusal.spec.ts` (with a copy of `isPolicyRefusal`) and `security/src/policy/graphql/refusal.spec.ts` pin the brand on what the guards throw; `shared-graphql/src/utils/errors/security-refusal.spec.ts` runs a real `applyGraphqlPolicy` refusal through both. Change both strings together, or neither recognises the other |
| `paginate` (offset) and `paginateCursor` (Relay) | the consumer monorepo pages by offset, federation by cursor; same name, incompatible signatures |
| `Principal` and `TokenPrincipal` | gateway-header shape vs JWT-claims shape — two different models of "the authenticated caller" |
| the REST filter helpers and the GraphQL filter DSL | two filter philosophies that shared a filename and two function names |
| `objectIdFromString` and `toObjectId` | the same conversion under two names; one aliases the other |
| `honoLanguageSource` in `shared-hono/src/i18n/language.ts` and its copy in `shared-graphql/src/integrations/hono.ts` | `@softistx/i18n` knows no server since 2.0: each Hono integration registers the request's language. `shared-graphql` does not depend on `shared-hono`, and an app may serve Yoga without it. Change both together |
| The ICU argument walk in `i18n/src/parse.ts` (`parseMessage`) and in `i18n-vue/src/core/catalogues.ts` | `@softistx/i18n-vue` depends on no `@nxgt` package, and its walk maps each kind to the TypeScript type `t()` takes, where `parseMessage` reports the ICU kind as written. Both parse with `@formatjs/icu-messageformat-parser`; a parser change is checked in both |

Converging each pair onto one implementation is real work with real decisions
in it. It is not a tidy-up, and it is not this repository's to do unasked.

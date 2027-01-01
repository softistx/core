# Tests and known state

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

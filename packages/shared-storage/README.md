# @softistx/shared-storage

Object storage over MinIO/S3: `StorageService`, `MinioService`, the GridFS
bridge, and `createLazyStorage`.

## Install

```bash
bun add @softistx/shared-storage
```

Private, on npm.softistx.com: add the `@softistx` scope to `bunfig.toml`, with the registry token (`NPM_REGISTRY_TOKEN`):

```toml
[install.scopes]
"@softistx" = { url = "https://npm.softistx.com/", token = "$NPM_REGISTRY_TOKEN" }
```

TypeScript is a peer:
`^6.0.3 || ^7.0.0`, the same range in every `@softistx/*` package, so the set
installs with either.

## Usage

```ts
import {
	createLazyStorage,
	StorageService,
	MinioService,
	GridFSService,
} from '@softistx/shared-storage';

const getStorage = createLazyStorage(process.env.S3_BUCKET);
await getStorage().write('avatars/1.png', body);
const handle = getStorage().file('avatars/1.png');
```

`createLazyStorage` must be bound to a **module-level** `const`, not a class
field: a per-request service that stored the getter on `this` would construct a
new `StorageService` every time the field initializer ran.

| Export | What it is |
| --- | --- |
| `StorageService` | Bun `S3Client` writes, plus a `MinioService` for bucket admin |
| `MinioService` | the minio SDK: ensure bucket, presign, list |
| `GridFSService` | Mongo GridFS (`paginate`, `upload`, `download`, `findById`, `delete`, `rename`); buckets `avatars`, `uploads`, `images`, `videos`, `files`. The constructor throws if `mongoose.connection.db` is missing — connect first. |
| `createLazyStorage(bucket)` | process-lifetime singleton getter |
| `S3_CREDENTIALS` | `{ endpoint, bucket, accessKeyId, secretAccessKey }` from env |

`StorageService` talks to Bun's `S3Client`: `write`, `list`, `file`,
`exists`, `presign`, `delete`, `size`, `stat`, `unlink`, `fetch`. `fetch`
takes a `bucket` option to read from another bucket; it defaults to the
constructor's bucket, itself `S3_BUCKET` by default. It fetches a URL presigned
for the request's method (`GET`, `HEAD`, `PUT`, `POST` or `DELETE`; any other
is a `fetch-failed`), so any key reads as it was written, a space, a `%` or a
non-ASCII character included, and the rest of the request — `headers` such as
`Range` or `Content-Type`, `signal`, a `PUT`'s `body` — goes through as given.
The URL signs only the host and carries its own credentials, so an `x-amz-*`
header (metadata, an ACL, a checksum), a `Host` or an `Authorization` header is
refused as `fetch-failed`: write metadata with `write`. MinIO methods whose
result types would otherwise leak minio's internal module are annotated
through the public `Client` (`Awaited<ReturnType<Client['putObject']>>`) so a
consumer's `.d.ts` resolves.

`presign(key, options)` returns a signed URL synchronously. `options` is Bun's
`S3FilePresignOptions` (`expiresIn` in seconds, `method`, `acl`, …):

```ts
const url = getStorage().presign('reports/2026.pdf', { expiresIn: 3600 });
const upload = getStorage().presign('uploads/avatar.png', { method: 'PUT' });
```

`presing()` is a deprecated alias of `presign()`, kept for existing callers
and removed in the next major.

## Errors

Every `StorageService` method rejects (or, for the synchronous `file` and
`presign`, throws) a `CustomException` with code 500 when the S3 call fails.
Its `message` is that method's key, and `debugMessage` holds the SDK's text:

| Method | Message key |
| --- | --- |
| `write` | `storage.errors.write-failed` |
| `list` | `storage.errors.list-failed` |
| `file` | `storage.errors.file-failed` |
| `exists` | `storage.errors.exists-failed` |
| `presign` (and the deprecated `presing`) | `storage.errors.presign-failed` |
| `delete` | `storage.errors.delete-failed` |
| `size` | `storage.errors.size-failed` |
| `stat` | `storage.errors.stat-failed` |
| `unlink` | `storage.errors.unlink-failed` |
| `fetch` | `storage.errors.fetch-failed` |

`delete`, `size`, `stat`, `unlink` and `fetch` first check the key exists. A
missing key is a 404 `storage.errors.file-not-found` with options `{ key }`,
not a 500.

The message is a key, not text: whoever renders the exception translates it
with its `options`. Merge the package's exported `resources` (`en` and `fr`)
into your translator, or the key is shown as is.

```ts
import { resources } from '@softistx/shared-storage';

// e.g. with i18next: addResourceBundle(lng, ns, ...) for each entry, or
// spread `resources.en` / `resources.fr` into your own resources.
```

## Things that bite

- **`StorageService`'s constructor fires an unawaited bucket-existence check.**
  Construct it lazily if the process may start before the bucket does. An
  unhandled rejection from that check would take the process down; the
  constructor catches and logs, but only after it has already been called.
- **`S3_ENDPOINT`, `S3_BUCKET`, `S3_USER`, `S3_PASSWORD` are read at import
  and default to a local MinIO** (`host.docker.internal:9000` / `minio` /
  `minio123` / `uploads`). A process that forgets to set them does not fail
  closed — it talks to that.
- **Specs skip themselves** unless all four variables are set. Infrastructure
  that is absent is not a failing test, and CI runs them against SeaweedFS.

## Docs

| Page | Read it when |
| --- | --- |
| [Troubleshooting](./docs/troubleshooting.md) | you have an error message in hand |

# @softistx/dns

Manage DNS records at a hosting provider from code. A small `DnsProvider`
interface and a Cloudflare implementation. A caller can **create** and
**update** records, never delete them: the interface has no delete, by design.

It writes records. To resolve names (MX, TXT lookups), use a resolver; this
package does not.

| Import | What |
| --- | --- |
| `@softistx/dns` | `cloudflare`, `DnsProviderError`, and the types |

## Install

```sh
bun add @softistx/dns
```

Private, on npm.softistx.com: add the `@softistx` scope to `bunfig.toml`, with the registry token (`NPM_REGISTRY_TOKEN`):

```toml
[install.scopes]
"@softistx" = { url = "https://npm.softistx.com/", token = "$NPM_REGISTRY_TOKEN" }
```


No dependency: it uses the platform `fetch` (Node 20.3+, Bun, Deno). The
`typescript` peer is only for the shipped types.

## Find a zone

`findZone` returns the active zone whose name is the longest suffix of the
name you give, so a delegated sub-zone wins over its parent.

```ts
import { cloudflare } from '@softistx/dns';

const dns = cloudflare({ token: process.env.CLOUDFLARE_TOKEN! });
const zone = await dns.findZone('mail.example.co.uk');
// { id: '...', name: 'example.co.uk' }
```

The token needs `Zone:Read` and `DNS:Edit`. A missing zone throws
`NOT_FOUND`.

## List records

`listRecords` walks every page (100 per page, at most 200 pages) and returns
them all. Past 200 pages it throws `UNAVAILABLE` rather than return a partial
list: filter by `name` or `type`.

```ts
const mx = await dns.listRecords(zone.id, { name: 'example.com', type: 'MX' });
// [{ id, name, type: 'MX', content: 'mx.example.com', ttl: 1, priority: 10 }]
```

## Create and fix records

A record is `{ name, type, content, ttl, priority?, proxied?, data? }`, with
`name` the full name. Types: `A`, `AAAA`, `MX`, `TXT`, `CNAME`, `SRV`, `CAA`.

```ts
await dns.createRecord(zone.id, {
  name: 'example.com', type: 'MX', content: 'mx.example.com', ttl: 1, priority: 10,
});

await dns.createRecord(zone.id, {
  name: 'example.com', type: 'CAA', content: '', ttl: 1,
  data: { flags: 0, tag: 'issue', value: 'letsencrypt.org' }, // SRV and CAA use data
});

// updateRecord replaces the whole record
await dns.updateRecord(zone.id, existing.id, { ...existing, content: '203.0.113.9' });
```

- `ttl: 1` means automatic at Cloudflare; otherwise 60 to 86400 seconds.
- A, AAAA and CNAME are written with `proxied: false` unless you set it. Mail
  records must never be proxied.
- A TXT is split into quoted chunks of at most 255 UTF-8 bytes for you (a DKIM
  key), with quotes and backslashes escaped. A value that is already quoted is
  accepted too. A listed TXT reads back as the plain value, so `content`
  compares equal to what you wrote. See [Writing records](docs/guide/records.md).

## Errors

Every failure is a `DnsProviderError` with a `code`.

```ts
import { DnsProviderError } from '@softistx/dns';

try {
  await dns.listRecords(zone.id);
} catch (e) {
  if (e instanceof DnsProviderError && e.code === 'RATE_LIMITED') {
    await sleep((e.retryAfter ?? 5) * 1000);
  } else throw e;
}
```

| Code | When |
| --- | --- |
| `AUTH` | 401 or 403: bad token or missing permission |
| `NOT_FOUND` | 404, or no zone covers the name |
| `RATE_LIMITED` | 429; `retryAfter` in seconds when Cloudflare says |
| `INVALID` | any other 4xx, or an argument the call refuses |
| `UNAVAILABLE` | 5xx, a network error, a timeout, an abort, a non-JSON or unexpected body, a listing over 200 pages |

`status` and `providerCodes` (Cloudflare's numeric codes) are set when there
was an answer.

## The token stays out of errors

The token never appears in an error's message, `cause`, stack or JSON, and no
header is copied into an error. A network error's original is dropped (it can
echo the request). The provider object holds the token only in a closure.

## Options and testing

Only `token` is required. `fetch` defaults to the global `fetch`.

```ts
cloudflare({
  token,
  timeout: 5_000,          // ms per request, default 10 000
  signal: controller.signal, // aborts every call
  fetch: fakeFetch,        // injected in tests
});
```

The base URL is fixed to `https://api.cloudflare.com/client/v4`. In tests,
inject a `fetch` that answers the Cloudflare envelope
(`{ success, errors, result, result_info }`); a wrapper that rewrites the URL
to a local `Bun.serve` works too.

More: [docs](./docs/README.md).

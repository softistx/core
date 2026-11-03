# Troubleshooting

Every failure is a `DnsProviderError`. Read `code`, then `status` and
`providerCodes`.

## `AUTH`: "Cloudflare 403: the token is invalid or lacks permission"

The token is wrong, expired, or lacks a permission. It needs `Zone:Read` and
`DNS:Edit` on the zone. A token limited to other zones also gives 403. Create
one in the Cloudflare dashboard (My Profile, API Tokens) and retry.

## `NOT_FOUND`: "No active Cloudflare zone covers ..."

No suffix of the name is an active zone visible to the token. The domain may be
pending (not yet active), on another account, or outside the token's zone
scope. A 404 on a record call means the zone or record id does not exist.

## `RATE_LIMITED`

Cloudflare answered 429. Wait `error.retryAfter` seconds (undefined when it did
not say; use a back-off of your own) and retry. Do not loop faster.

```ts
await sleep((e.retryAfter ?? 5) * 1000);
```

## `INVALID`

Cloudflare refused the request (400, 409, 422...), or an argument was refused
before any request: an empty token given to `cloudflare()`, an empty id, or a
name with fewer than two labels given to `findZone`.
The message carries Cloudflare's own text, and `providerCodes` its codes.
Common causes: an MX without `priority`, a CNAME next to another record of the
same name, a duplicate record, a TTL out of range.

## `UNAVAILABLE`

A 5xx, a network error, a timeout (default 10 s), an abort, or an answer that
was not JSON. The original network error is deliberately not attached, because
it can echo the request. Retry with a back-off.

### `Cloudflare answered with an unexpected body`

Cloudflare answered 200 with JSON that is not the expected shape (a `null` or
array body, or a `result` that is not a list of records). Retry; if it
persists, report it with the request that triggered it.

### `Cloudflare lists more than 200 pages of records ...`

`listRecords` reads at most 200 pages (20 000 records) and refuses to return a
truncated list. Narrow it with a filter:

```ts
await dns.listRecords(zone.id, { name: 'example.com', type: 'MX' });
```

## The token must never show in logs

It does not appear in any error. If you log the options object you passed to
`cloudflare()`, you log the token yourself; log `error.code` and `error.message`
instead.

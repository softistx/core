# Writing records

## Apply a mail setup without deleting anything

Read what exists, then create what is missing and fix what differs.

```ts
import { cloudflare, type DnsRecordInput } from '@softistx/dns';

const dns = cloudflare({ token });
const zone = await dns.findZone('example.com');
const existing = await dns.listRecords(zone.id, { name: 'example.com', type: 'MX' });

const wanted: DnsRecordInput = {
  name: 'example.com', type: 'MX', content: 'mx.example.com', ttl: 1, priority: 10,
};
const same = existing.find((r) => r.content === wanted.content);
if (!same) await dns.createRecord(zone.id, wanted);
```

A record that should go away is removed by hand in the provider's dashboard.

## Zone lookup

`findZone('a.b.example.co.uk')` asks Cloudflare for `a.b.example.co.uk`, then
`b.example.co.uk`, then `example.co.uk`, and stops at the first active zone. It
never asks for a bare TLD. That is one request per label in the worst case.

## Names

`name` is always the full name (`example.com` for the apex, `_dmarc.example.com`
for a label). Cloudflare returns full names too, but in lowercase: lowercase
the name you compare with, and the comparison with a listed record then works.
`listRecords` matches `name` exactly.

## TXT

`content` is the plain value, and it comes back as the plain value: comparing
`content` of a listed TXT with the one you wrote works as is. The package
quotes and escapes it for Cloudflare (a value over 255 bytes, or holding a
quote or a backslash, is sent as quoted chunks of at most 255 UTF-8 bytes) and
unquotes, joins and unescapes what Cloudflare returns. A value you pass already
quoted (`"a" "b"`) is accepted and reads back plain (`ab`).

## SRV and CAA

Put the fields in `data`; `content` is ignored and not sent.

```ts
await dns.createRecord(zone.id, {
  name: '_submission._tcp.example.com', type: 'SRV', content: '', ttl: 1,
  data: { priority: 0, weight: 1, port: 587, target: 'mx.example.com' },
});
```

## Proxied

Only A, AAAA and CNAME have a proxy. They are written `proxied: false` unless
you pass `proxied: true`. `updateRecord` replaces the record (a PUT), so pass the
`proxied` you want to keep. It also resets the record's Cloudflare `comment` and
`tags`, which this package does not read or write.

## Timeouts and aborts

Each request has its own timeout (10 s by default). The `signal` option aborts
every call of the provider. Both surface as `UNAVAILABLE`.

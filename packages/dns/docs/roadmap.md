# Roadmap

## Now

Nothing in progress.

## Next

- Other providers behind the same interface, when a consumer needs one.

## Later

Nothing yet.

## Not planned

- **Deleting records.** The interface has no delete, by design: callers can
  create or fix, never remove.
- **Resolving names.** This package writes to a host; it does not query DNS.
- **Proxied mail records.** Records are written unproxied unless asked.

## Shipped

- 0.1.0: the `DnsProvider` interface and the Cloudflare implementation
  (find a zone, list, create, update).

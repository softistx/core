---
"@nxgt/dns": minor
---

First release: a `DnsProvider` interface (find a zone, list, create and update records, with no delete) and a `cloudflare({ token })` implementation. Every failure is a `DnsProviderError` with a code (`AUTH`, `NOT_FOUND`, `RATE_LIMITED`, `INVALID`, `UNAVAILABLE`), and the token never appears in one.

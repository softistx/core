# @nxgt/dns

## 0.1.0

### Minor Changes

- [#351](https://github.com/softistx/nxgt-core/pull/351) [`14e5c77`](https://github.com/softistx/nxgt-core/commit/14e5c771235e04c2c9a891b9fc9ae35551e76830) Thanks [@SteveGT96](https://github.com/SteveGT96)! - First release: a `DnsProvider` interface (find a zone, list, create and update records, with no delete) and a `cloudflare({ token })` implementation. Every failure is a `DnsProviderError` with a code (`AUTH`, `NOT_FOUND`, `RATE_LIMITED`, `INVALID`, `UNAVAILABLE`), and the token never appears in one.

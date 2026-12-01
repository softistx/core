---
"@softistx/web-push": minor
---

New package: send Web Push from a server. VAPID ES256 JWT (RFC 8292), `aes128gcm` payload encryption (RFC 8291 and RFC 8188) with Web Crypto only, `TTL`, `Urgency` and `Topic`, a typed outcome (`sent`, `gone`, `retryable` with `retryAfterMs`, `refused`), an endpoint check, a key-pair generator and key check, and `@softistx/web-push/testing` with a fake sender and a decrypt helper.

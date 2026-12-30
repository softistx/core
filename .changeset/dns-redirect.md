---
"@softistx/dns": patch
---

The Cloudflare provider no longer follows redirects, so the API token never travels to a redirect's target. A 3xx answer now fails with `UNAVAILABLE`.

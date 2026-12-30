---
"@softistx/security": patch
---

The remote policy pull no longer follows redirects: a 3xx answer fails the pull with `FETCH_FAILED`, so the bearer `token` never travels to a redirect's target. If your publisher redirects, point `url` at the final address. (#485)

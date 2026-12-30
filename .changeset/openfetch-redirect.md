---
"@softistx/shared-hono": patch
---

`openfetchServiceUser()` given a gateway secret sets `redirect: 'error'` on the request: `fetch` keeps custom headers across a redirect, even to another origin, so the secret could leave the service. A service that answers such a call with a 3xx now makes it fail; call the final address.

---
'@softistx/security': minor
---

Add `@softistx/security/policy/remote`: `remotePolicy()` is a `PolicySource` that pulls rules signed as a compact JWS (RS256, PS256, ES256 or EdDSA, checked for `typ`, `aud`, `iss`, expiry and a never-decreasing `ver`), holds the last good copy through outages, and accepts a `PolicyStore` (`filePolicyStore(path)` ships) so a restart serves the policy before any network call. Rules go through the restricted profile. `jose` loads only for users of this subpath. The guards accept a source in the next release.

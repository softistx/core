---
'@softistx/security': minor
---

Add `@softistx/security/policy/remote`: `remotePolicy()` is a `PolicySource` that pulls rules signed as a compact JWS (RS256, PS256, ES256 or EdDSA, checked for `typ`, `aud`, `exp`, `nbf`, `iss` when `issuer` is given, and a never-decreasing `ver`), holds the last good copy through outages, aborts a pull after `timeoutMs`, and accepts a `PolicyStore` (`filePolicyStore(path)` ships) so a restart serves the policy before any network call. A restored copy is provisional until it is verified against the live keys, then promoted or dropped; it can be pinned with `trustedKeys` and is withdrawn beyond `maxStaleMs` past its expiry, also while serving. Give `jwksUri`, `issuer`, or both. Rules go through the restricted profile. A withdrawn policy (expired beyond `maxStaleMs`, or refused by the live keys) reaches `subscribe` listeners as `null`. `jose` loads only for users of this subpath. The guards accept a source in the next release.

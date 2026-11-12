---
'@softistx/security': minor
---

Add the `PolicySource` port (`current()`, `subscribe()`, `isPolicySource`, `policySource(impl)` which validates and binds your implementation; a `subscribe` listener receives the new policy, or `null` when the source withdraws its policy, and `current()` is authoritative) and `staticPolicySource(raw, { profile? })` to `@softistx/security/policy`, and a restricted rules profile: `parseRules(raw, { profile: 'restricted' })` and `RestrictedRulesSchema` accept only `public`, `authenticated`, `permissions` and `relations`, refuse `expression`, `authorities`, `keto`, providers, `cors` and `rateLimit` with an error naming the section and path, and force `global.unmatched` to `deny`. `RestrictedRulesError`, `assertRestrictedRules` and the `ParseRulesOptions` type are exported. The default profile is unchanged.

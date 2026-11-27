# Restricted profile and `PolicySource`

> 5.x takes security fixes only; the policy engine continues in `@softistx/limix` ([migration guide](https://github.com/softistx/limix/blob/develop/packages/limix/docs/migrating-from-security.md)).
> limix 1.0 has no restricted profile yet.

The building block for rules that arrive from elsewhere. `policyGuard` and
`applyGraphqlPolicy` accept a `PolicySource`, and
[`remotePolicy()`](./remote-policy.md) is a source that pulls signed rules.

## What the profile accepts

`parseRules(raw, { profile: 'restricted' })` keeps only the declarative terms:
`public`, `authenticated`, `permissions` and `relations` (with `onDeny` and
`message`). `global` may hold `basePath` and `unmatched`, and `unmatched` is
always `deny`: absent becomes `deny`, `allow` is refused.

Refused, each with its path: `expression`, `authorities`, `keto`, `cors`,
`rateLimit`, `global.providers`, unknown keys, unknown top-level sections and
the names `__proto__`, `constructor`, `prototype`.

```ts
import { parseRules, RestrictedRulesError } from '@softistx/security/policy';

try {
  parseRules(raw, { profile: 'restricted' });
} catch (e) {
  if (e instanceof RestrictedRulesError) {
    for (const line of e.violations) console.error(line);
  }
}
```

Schema failures (an unknown method, a malformed `permissions`) arrive in the
same error as `path: message` lines. See [Troubleshooting](../troubleshooting.md).

## `PolicySource`

```ts
import { isPolicySource, staticPolicySource } from '@softistx/security/policy';

const source = staticPolicySource(raw, { profile: 'restricted' });
source.current(); // CompiledPolicy; null only for a source with no policy yet
const off = source.subscribe((policy) => {}); // never fires for a static source
off();
isPolicySource(source); // true; false for raw rules
```

`policySource(impl)` brands a custom `{ current, subscribe }` pair; the README
shows one.

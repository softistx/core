---
'@softistx/security': major
---

A rules document now rejects unknown top-level keys at construction: `parseRules`, `loadRulesFromFile`, `policyGuard` and `applyGraphqlPolicy` throw an error naming the key, where they used to strip it silently. Keys starting with `x-` are accepted (for YAML anchors) and dropped from the parsed output. The shipped `schema/rules.schema.json` declares them with `patternProperties`.

Migration: unknown top-level keys now throw; rename typos, keep extension blocks under an `x-` prefix. `RulesSchema` is now a `ZodPipe` (`z.preprocess` that drops the `x-` keys, then the strict object), so `.shape`, `.extend`, `.pick` and `.strict` are gone from it: use `RulesSchema.out` for the strict object schema (it does not drop `x-` keys), or compose `zGlobalConfig`, `zRestRules` and `zGraphqlRules`; `RulesSchema.parse` and `Rules` are unchanged. See the [migration guide](https://github.com/softistx/nxgt-core/blob/develop/packages/security/docs/guide/migrating-to-5.md#unknown-top-level-keys-throw).

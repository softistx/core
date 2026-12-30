---
"@softistx/i18n": patch
---

French defaults have a non-breaking space (U+00A0) before `?` `:` `;` `!`, and lose a doubled space and a space before a full stop in the `validation` messages. Update a test that compares these strings with plain spaces. (#331)

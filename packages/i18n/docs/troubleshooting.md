# Troubleshooting

## `@softistx/i18n: registerCatalogue needs a language name, got …`

**When:** `registerCatalogue` is called. A `TypeError`.
**Why:** the language is not a usable name, for example an empty string.
**Fix:** pass a language code such as `'de'`.

## `@softistx/i18n: no catalogue is registered for "…"; call registerCatalogue("…", …) first`

**When:** `setFallbackLanguage`. A `RangeError`.
**Why:** that language has no catalogue yet.
**Fix:** register it before making it the fallback.

## `@softistx/i18n: mergeCatalogues takes catalogue objects, got …`

**When:** `mergeCatalogues` or `registerCatalogue`. A `TypeError`.
**Why:** a catalogue is `null` or not an object.
**Fix:** pass a plain object.

## `@softistx/i18n: EXPECT_ARGUMENT_CLOSING_BRACE at 1:7 in "Hello {name"`

**When:** `parseMessage`. A `MessageSyntaxError`; the code, position and message
in the text vary.
**Why:** the ICU message does not parse.
**Fix:** correct the message at the reported line and column.

## A key is returned instead of a message

**When:** `translate` returns for example `users.greeting`.
**Why:** neither the language nor the fallback has that key.
**Fix:** register the catalogue that holds it, or pass it to `createTranslator`.

## A server always answers in the fallback language

**When:** requests name another language.
**Why:** no language source is registered, and there is no `localStorage` on a
server.
**Fix:** `registerLanguageSource` with a function that reads the request's
language.

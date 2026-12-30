# Translating

Turn a message key into text in the current language.

```ts
import { translate } from '@softistx/i18n';

translate('errors.not-found');
translate('errors.not-found', {}, 'fr');
```

```ts
translate(key: LocaleKey, context?: TranslationContext, language?: LanguageProvider): string
createTranslator<K extends string = LocaleKey>(resources = {}, localeProvider = getLanguage)
```

`context` holds the ICU arguments. `language` is a language name or a function
returning one. `translate` does not throw: an unknown key is returned as is, and
a message that fails to format is logged with `console.error` and returned
unformatted. A key missing in the language is looked up in the fallback
language.

`createTranslator` returns `(key, context?, provideLanguage?) => string` over
your own catalogues:

```ts
import { createTranslator } from '@softistx/i18n';

const t = createTranslator<'users.greeting'>({
	en: { users: { greeting: 'Hello {name}' } },
	fr: { users: { greeting: 'Bonjour {name}' } },
});
t('users.greeting', { name: 'Ada' }, 'fr');
```

## Where the language comes from

`getLanguage()` takes the first answer from: registered sources in order,
`localStorage.language` (`LANGUAGE_KEY`), then the fallback (`'en'`).

```ts
import { registerLanguageSource } from '@softistx/i18n';

const current: { language?: string } = {};
const remove = registerLanguageSource(() => current.language);
remove();
```

A source that returns nothing, names a language with no catalogue, or throws is
skipped. `languageFromSources()` returns what the sources say, without the
`localStorage` and fallback steps. `SUPPORTED_LANGUAGES` (and
`supportedLanguages()`) list the languages that have a catalogue.

`setFallbackLanguage(language)` changes the fallback and
`getFallbackLanguage()` reads it.

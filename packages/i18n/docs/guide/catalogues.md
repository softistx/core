# Catalogues

Add languages and messages at runtime. The package ships `en` and `fr`.

```ts
import { registerCatalogue, translate } from '@softistx/i18n';

registerCatalogue('de', { errors: { 'not-found': 'Nicht gefunden' } });
translate('errors.not-found', {}, 'de');
```

`registerCatalogue(language, catalogue, options?)` deep-merges over what the
language already has.

| Option | Type | Default | Effect |
| --- | --- | --- | --- |
| `replace` | `boolean` | `false` | drop earlier registrations of this language first; the package's own messages stay |

`registeredCatalogues()` returns what `translate` reads, by language.

## Typing your own keys

```ts
import { translate } from '@softistx/i18n';

declare module '@softistx/i18n' {
	interface LocaleKeys {
		'labels.item': true;
	}
}

translate('labels.item');
```

The declaration checks names only; registering the message is still required.

## Merging

`mergeCatalogues(base, ...overrides)` merges branch by branch, the last override
wins, `undefined` and `null` are skipped, inputs are not changed.

```ts
import { mergeCatalogues, resources } from '@softistx/i18n';

export const en = mergeCatalogues(resources.en, {
	errors: { 'not-found': 'Missing' },
});
```

## Checking messages

```ts
import { parseMessage } from '@softistx/i18n';

parseMessage('{n, plural, one {# file by {who}} other {# files}}');
// [{ name: 'n', kind: 'plural' }, { name: 'who', kind: 'argument' }]
```

`kind` is an `ArgumentKind`: `argument`, `number`, `date`, `time`, `select`,
`plural`, `selectordinal` or `tag`. A message that does not parse throws
`MessageSyntaxError` (`code`, `source`, `offset`, `line`, `column`).

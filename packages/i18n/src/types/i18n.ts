import type { resources } from '../resources';
import type { FlatObject } from './path';

/**
 * The keys an application registers at run time (`registerCatalogue`), for it
 * to declare. Empty here; each property name widens `LocaleKey`:
 *
 *     declare module '@softistx/i18n' {
 *         interface LocaleKeys {
 *             'labels.item': true;
 *         }
 *     }
 */
// biome-ignore lint/suspicious/noEmptyInterface: an application augments it.
export interface LocaleKeys {}

export type LocaleKey =
	keyof FlatObject<typeof resources.en, string> | (keyof LocaleKeys & string);

/**
 * A language name, as a catalogue is registered under it: `'en'`, `'fr'`,
 * `'pt-BR'`. Since 3.0 any string — a language is data an app registers, not
 * a list this package fixes. `SUPPORTED_LANGUAGES` says which have one.
 */
export type Language = string;

/** The languages this package ships catalogues for. */
export type BuiltInLanguage = keyof typeof resources;

/** Messages by key, nested: `{ errors: { 'not-found': '…' } }`. */
export type Catalogue = { readonly [key: string]: string | Catalogue };

export type TranslationContext =
	| {
			[k: string]:
				| ((children: any) => any)
				| string
				| number
				| boolean
				| object
				| Record<string, any>;
	  }
	| undefined;

export type LanguageProvider = (() => Language) | Language;

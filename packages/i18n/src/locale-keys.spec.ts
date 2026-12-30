import { describe, expect, it } from 'bun:test';
import { registerCatalogue } from './catalogues';
import { translate } from './i18n';

// What an application writes against '@softistx/i18n'.
declare module './types/i18n' {
	interface LocaleKeys {
		'spec.locale-keys': true;
	}
}

describe('LocaleKeys', () => {
	it('lets translate() take a key the application declares', () => {
		registerCatalogue('en', { spec: { 'locale-keys': 'declared' } });
		expect(translate('spec.locale-keys', undefined, 'en')).toBe('declared');
	});
});

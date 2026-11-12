import { describe, expect, it } from 'bun:test';
import { isPolicyRefusal, POLICY_REFUSAL } from './policy-refusal';

const fields = {
	status: 403,
	messageKey: 'errors.forbidden',
	errorCode: 'FORBIDDEN',
};
const branded = (extra: Record<string, unknown> = {}) =>
	Object.assign(new Error('x'), { [POLICY_REFUSAL]: true }, fields, extra);

describe('isPolicyRefusal', () => {
	it('recognises the brand with its fields', () => {
		expect(isPolicyRefusal(branded())).toBe(true);
	});
	it('refuses the fields without the brand', () => {
		expect(isPolicyRefusal(Object.assign(new Error('x'), fields))).toBe(false);
		expect(isPolicyRefusal(branded({ [POLICY_REFUSAL]: false }))).toBe(false);
	});
	it.each([0, 200, Number.NaN, '403', 403.5, 600])(
		'refuses a branded error with status %p',
		(status) => {
			expect(isPolicyRefusal(branded({ status }))).toBe(false);
		},
	);
	it('refuses a branded error with no messageKey or errorCode', () => {
		expect(isPolicyRefusal(branded({ messageKey: undefined }))).toBe(false);
		expect(isPolicyRefusal(branded({ errorCode: undefined }))).toBe(false);
	});
	it('refuses non-objects', () => {
		expect(isPolicyRefusal(null)).toBe(false);
		expect(isPolicyRefusal('x')).toBe(false);
	});
});

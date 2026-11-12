import { describe, expect, it } from 'bun:test';
import { isPolicyRefusal, POLICY_REFUSAL } from './policy-refusal';

describe('isPolicyRefusal', () => {
	it('recognises the brand', () => {
		expect(
			isPolicyRefusal(
				Object.assign(new Error('x'), { [POLICY_REFUSAL]: true }),
			),
		).toBe(true);
	});
	it('recognises the shape', () => {
		const shaped = Object.assign(new Error('x'), {
			status: 403,
			messageKey: 'errors.forbidden',
			errorCode: 'FORBIDDEN',
		});
		expect(isPolicyRefusal(shaped)).toBe(true);
	});
	it('refuses an incomplete shape, a false brand and non-objects', () => {
		expect(
			isPolicyRefusal(Object.assign(new Error('x'), { status: 403 })),
		).toBe(false);
		expect(
			isPolicyRefusal(
				Object.assign(new Error('x'), { [POLICY_REFUSAL]: false }),
			),
		).toBe(false);
		expect(isPolicyRefusal(null)).toBe(false);
		expect(isPolicyRefusal('x')).toBe(false);
	});
});

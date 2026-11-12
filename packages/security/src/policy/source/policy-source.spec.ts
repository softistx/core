import { describe, expect, it } from 'bun:test';
import { parseRules } from '../load-rules';
import { isPolicySource, policySource } from './policy-source';
import { staticPolicySource } from './static-policy-source';

describe('staticPolicySource', () => {
	it('returns the same parsed policy every time', () => {
		const source = staticPolicySource({
			rest: { '/x': { GET: { public: true } } },
		});
		expect(source.current()).not.toBeNull();
		expect(source.current()).toBe(source.current());
	});

	it('never notifies and unsubscribes as a no-op', () => {
		const source = staticPolicySource({});
		let calls = 0;
		const off = source.subscribe(() => calls++);
		off();
		off();
		expect(calls).toBe(0);
	});

	it('applies the restricted profile and throws on a forbidden term', () => {
		expect(() =>
			staticPolicySource(
				{ rest: { '/x': { GET: { expression: { value: 'x' } } } } },
				{ profile: 'restricted' },
			),
		).toThrow('`expression` is not allowed in the restricted profile');
		expect(
			staticPolicySource({}, { profile: 'restricted' }).current(),
		).not.toBeNull();
	});
});

describe('isPolicySource', () => {
	it('tells a source from rules and from other values', () => {
		expect(isPolicySource(staticPolicySource({}))).toBe(true);
		expect(
			isPolicySource(
				policySource({ current: () => null, subscribe: () => () => {} }),
			),
		).toBe(true);
		expect(isPolicySource({ rest: {} })).toBe(false);
		expect(isPolicySource(parseRules({}))).toBe(false);
		expect(
			isPolicySource({ current: () => null, subscribe: () => () => {} }),
		).toBe(false);
		expect(isPolicySource(null)).toBe(false);
	});
});

describe('isPolicySource shape', () => {
	it('requires current and subscribe to be functions', () => {
		const ok = policySource({ current: () => null, subscribe: () => () => {} });
		expect(isPolicySource({ ...ok, current: 1 })).toBe(false);
		expect(isPolicySource({ ...ok, subscribe: undefined })).toBe(false);
	});
});

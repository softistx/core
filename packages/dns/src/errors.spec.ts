import { expect, test } from 'bun:test';
import { DnsProviderError } from './errors';

test('carries code, status and retryAfter, and serialises them', () => {
	const e = new DnsProviderError('RATE_LIMITED', 'slow down', {
		status: 429,
		retryAfter: 9,
	});
	expect(e).toBeInstanceOf(Error);
	expect(e.name).toBe('DnsProviderError');
	expect(JSON.parse(JSON.stringify(e))).toMatchObject({
		code: 'RATE_LIMITED',
		status: 429,
		retryAfter: 9,
		message: 'slow down',
	});
});

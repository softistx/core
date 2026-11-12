import { afterEach } from 'bun:test';
import type { RemotePolicyError } from './errors';
import {
	AUDIENCE,
	type createPublisher,
	T0,
	TYP,
	URL_JWKS,
	URL_RULES,
} from './publisher.fixture';
import { remotePolicy } from './remote-policy';
import type { RemotePolicy, RemotePolicyOptions, StoredPolicy } from './types';

export type Publisher = Awaited<ReturnType<typeof createPublisher>>;
export const live: RemotePolicy[] = [];
afterEach(() => {
	for (const p of live.splice(0)) p.stop();
});

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
export const sec = (ms: number) => Math.floor(ms / 1000);

export const memoryStore = (value: StoredPolicy | null = null) => ({
	value,
	async read() {
		return this.value;
	},
	async write(v: StoredPolicy) {
		this.value = v;
	},
});

export function boot(
	publisher: Publisher,
	extra: Partial<RemotePolicyOptions>,
	now = T0,
) {
	const errors: RemotePolicyError[] = [];
	const policy = remotePolicy({
		url: URL_RULES,
		audience: AUDIENCE,
		typ: TYP,
		jwksUri: URL_JWKS,
		intervalMs: 3_600_000,
		fetch: publisher.fetch,
		now: () => now,
		onError: (e) => errors.push(e),
		...extra,
	});
	live.push(policy);
	return { policy, errors, codes: () => errors.map((e) => e.code) };
}

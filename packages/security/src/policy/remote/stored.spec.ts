import { afterAll, afterEach, beforeAll, describe, expect, it } from 'bun:test';
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { RemotePolicyError } from './errors';
import { filePolicyStore } from './file-store';
import {
	AUDIENCE,
	createPublisher,
	T0,
	TYP,
	URL_JWKS,
	URL_RULES,
} from './publisher.fixtures';
import { remotePolicy } from './remote-policy';
import type { PolicyStore, RemotePolicy, StoredPolicy } from './types';

const live: RemotePolicy[] = [];
afterEach(() => {
	for (const p of live.splice(0)) p.stop();
});

const memoryStore = (
	value: StoredPolicy | null = null,
): PolicyStore & { value: StoredPolicy | null } => ({
	value,
	async read() {
		return this.value;
	},
	async write(v) {
		this.value = v;
	},
});

function boot(
	publisher: Awaited<ReturnType<typeof createPublisher>>,
	store: PolicyStore,
	now = T0,
	warnings: string[] = [],
	errors: RemotePolicyError[] = [],
) {
	const policy = remotePolicy({
		url: URL_RULES,
		audience: AUDIENCE,
		typ: TYP,
		jwksUri: URL_JWKS,
		intervalMs: 3_600_000,
		fetch: publisher.fetch,
		now: () => now,
		store,
		onError: (e) => errors.push(e),
		logger: { info() {}, error() {}, warn: (m) => warnings.push(m) },
	});
	live.push(policy);
	return policy;
}

describe('remotePolicy: the store', () => {
	it('survives a restart: the second instance holds the policy before any network call', async () => {
		const publisher = await createPublisher();
		await publisher.publish(4);
		const store = memoryStore();
		const first = boot(publisher, store);
		await first.ready;
		await first.refresh();
		expect(store.value?.etag).toBe('"v4"');
		expect(store.value?.jwks.keys).toHaveLength(1);

		publisher.state.down = true;
		const before = publisher.state.calls.rules;
		const second = boot(publisher, store);
		await second.ready;
		expect(second.version()).toBe(4);
		expect(second.current()).not.toBeNull();
		// ready resolved from the store; the first pull of the second instance
		// is the only network call, and it fails without losing the rules.
		expect(publisher.state.calls.rules - before).toBeLessThanOrEqual(1);
	});

	it('pulls unconditionally after a restart, then sends the live etag', async () => {
		const publisher = await createPublisher();
		await publisher.publish(2);
		const store = memoryStore();
		await boot(publisher, store).ready;
		const second = boot(publisher, store);
		await second.ready;
		await second.refresh();
		expect(publisher.state.conditional.at(-1)).toBeNull();
		expect(second.version()).toBe(2);
		await second.refresh();
		expect(publisher.state.conditional.at(-1)).toBe('"v2"');
	});

	it('does not let a stored etag hide a newer policy', async () => {
		const publisher = await createPublisher();
		await publisher.publish(3);
		const store = memoryStore({
			jws: publisher.state.body,
			jwks: publisher.jwks,
			etag: '"v7"',
		});
		await publisher.publish(7);
		const restarted = boot(publisher, store);
		await restarted.ready;
		await restarted.refresh();
		expect(restarted.version()).toBe(7);
	});

	it('serves an expired stored copy as last known good, with a warning', async () => {
		const publisher = await createPublisher();
		await publisher.publish(1, '/a', { exp: Math.floor(T0 / 1000) + 60 });
		const store = memoryStore();
		await boot(publisher, store).ready;
		publisher.state.down = true;
		const warnings: string[] = [];
		const later = boot(publisher, store, T0 + 3_600_000, warnings);
		await later.ready;
		expect(later.version()).toBe(1);
		expect(warnings.some((w) => w.includes('expired'))).toBe(true);
	});

	it('ignores a stored copy whose signature does not verify, reporting STORE', async () => {
		const publisher = await createPublisher();
		const other = await createPublisher();
		await publisher.publish(1);
		await other.publish(1);
		const store = memoryStore();
		store.value = { jws: other.state.body, jwks: publisher.jwks };
		publisher.state.down = true;
		const errors: RemotePolicyError[] = [];
		const policy = boot(publisher, store, T0, [], errors);
		await policy.refresh();
		expect(policy.current()).toBeNull();
		expect(errors.map((e) => e.code)).toContain('STORE');
	});

	it('reports a failing store through onError and keeps serving', async () => {
		const publisher = await createPublisher();
		await publisher.publish(1);
		const errors: RemotePolicyError[] = [];
		const store: PolicyStore = {
			read: async () => {
				throw new Error('read boom');
			},
			write: async () => {
				throw new Error('write boom');
			},
		};
		const policy = boot(publisher, store, T0, [], errors);
		await policy.ready;
		await policy.refresh();
		expect(policy.version()).toBe(1);
		expect(errors.map((e) => e.code)).toEqual(['STORE', 'STORE']);
	});
});

// The machine's temp folder stalls for seconds under load (measured: 2.9 s for
// a handful of calls), so these file tests get a generous timeout.
const SLOW_FS = { timeout: 30_000 };

describe('filePolicyStore', () => {
	let root = '';
	beforeAll(async () => {
		root = await mkdtemp(join(tmpdir(), 'remote-policy-'));
	}, SLOW_FS.timeout);
	afterAll(async () => {
		await rm(root, { recursive: true, force: true });
	}, SLOW_FS.timeout);

	it(
		'reads null when absent, writes atomically and round-trips',
		async () => {
			const dir = join(root, 'round-trip');
			const path = join(dir, 'nested', 'policy.json');
			const store = filePolicyStore(path);
			expect(await store.read()).toBeNull();
			const value: StoredPolicy = {
				jws: 'a.b.c',
				jwks: { keys: [] },
				etag: '"1"',
			};
			await store.write(value);
			await store.write({ ...value, etag: '"2"' });
			expect((await store.read())?.etag).toBe('"2"');
			expect(await readdir(join(dir, 'nested'))).toEqual(['policy.json']);
			expect(JSON.parse(await readFile(path, 'utf8')).jws).toBe('a.b.c');
		},
		SLOW_FS.timeout,
	);

	it(
		'throws on a file that is not a stored policy',
		async () => {
			const dir = join(root, 'malformed');
			await mkdir(dir, { recursive: true });
			const path = join(dir, 'p.json');
			await Bun.write(path, '{"x":1}');
			await expect(filePolicyStore(path).read()).rejects.toThrow(
				'not a stored policy',
			);
		},
		SLOW_FS.timeout,
	);

	it(
		'leaves no temp file behind when a write fails',
		async () => {
			const dir = join(root, 'failed');
			const path = join(dir, 'policy.json');
			// A directory where the file should be: the rename over it fails.
			await mkdir(join(path, 'keep'), { recursive: true });
			const value: StoredPolicy = { jws: 'a.b.c', jwks: { keys: [] } };
			await expect(filePolicyStore(path).write(value)).rejects.toThrow();
			expect(await readdir(dir)).toEqual(['policy.json']);
		},
		SLOW_FS.timeout,
	);

	it(
		'never lets an older write rename over a newer one',
		async () => {
			const path = join(root, 'ordered', 'policy.json');
			const store = filePolicyStore(path);
			const at = (etag: string): StoredPolicy => ({
				jws: 'a.b.c',
				jwks: { keys: [] },
				etag,
			});
			for (let i = 0; i < 20; i++) {
				await Promise.all([
					store.write(at(`"a${i}"`)),
					store.write(at(`"b${i}"`)),
				]);
				expect((await store.read())?.etag).toBe(`"b${i}"`);
			}
			expect(await readdir(join(root, 'ordered'))).toEqual(['policy.json']);
		},
		SLOW_FS.timeout,
	);

	it(
		'never reports success for an older write when the newer rename failed',
		async () => {
			const dir = join(root, 'newer-fails');
			const path = join(dir, 'policy.json');
			// A directory where the file should be: every rename fails.
			await mkdir(join(path, 'keep'), { recursive: true });
			const store = filePolicyStore(path);
			const at = (etag: string): StoredPolicy => ({
				jws: 'a.b.c',
				jwks: { keys: [] },
				etag,
			});
			for (let i = 0; i < 20; i++) {
				const results = await Promise.allSettled([
					store.write(at(`"old${i}"`)),
					store.write(at(`"new${i}"`)),
				]);
				expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected']);
			}
		},
		SLOW_FS.timeout,
	);
});

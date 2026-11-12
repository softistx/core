import { policySource } from '../source';
import { type CycleContext, pullOnce } from './cycle';
import { createHolder } from './holder';
import { createKeys } from './keys';
import { createReporter } from './reporter';
import { restoreFromStore } from './restore';
import type {
	RemotePolicy,
	RemotePolicyLogger,
	RemotePolicyOptions,
} from './types';
import { assertOptions } from './validate';

const NOOP_LOGGER: RemotePolicyLogger = { info() {}, warn() {}, error() {} };

/**
 * A `PolicySource` that pulls rules signed as a compact JWS, verifies them
 * against the publisher's keys and holds the last good copy. Any failure
 * keeps that copy serving and is reported through `onError`.
 */
export function remotePolicy(options: RemotePolicyOptions): RemotePolicy {
	assertOptions(options);
	const fetchImpl = options.fetch ?? fetch;
	const now = options.now ?? Date.now;
	const logger = options.logger ?? NOOP_LOGGER;
	const timeoutMs = options.timeoutMs ?? 10_000;
	const issuer = options.issuer ? { issuer: options.issuer } : {};
	const fail = createReporter(options, logger);
	const holder = createHolder({
		now,
		logger,
		maxStaleMs: options.maxStaleMs ?? 86_400_000,
		onExpired: fail,
		...(options.onChange ? { onChange: options.onChange } : {}),
	});
	const stopper = new AbortController();
	const restored = restoreFromStore(options, {
		holder,
		logger,
		now,
		fail,
		stopped: stopper.signal,
	});
	const context: CycleContext = {
		url: options.url,
		typ: options.typ,
		audience: options.audience,
		timeoutMs,
		fetch: fetchImpl,
		now,
		holder,
		fail,
		signal: stopper.signal,
		// A pull waits for the store: a stored copy never replaces a newer pull.
		restored,
		keys: createKeys({
			fetch: fetchImpl,
			timeoutMs,
			...(options.jwksUri ? { jwksUri: options.jwksUri } : {}),
			...issuer,
		}),
		...issuer,
		...(options.token !== undefined ? { token: options.token } : {}),
		...(options.store ? { store: options.store } : {}),
	};

	let inFlight: Promise<boolean> | undefined;
	const refresh = (): Promise<boolean> => {
		inFlight ??= pullOnce(context).finally(() => {
			inFlight = undefined;
		});
		return inFlight;
	};
	void refresh();
	const timer = setInterval(() => void refresh(), options.intervalMs ?? 60_000);
	timer.unref();

	const source = policySource({
		current: () => {
			holder.expire();
			return holder.get()?.verified.policy ?? null;
		},
		subscribe: holder.subscribe,
	});
	return Object.assign(source, {
		ready: holder.ready,
		refresh,
		stop: () => {
			clearInterval(timer);
			stopper.abort();
		},
		age: () => {
			const held = holder.get();
			return held ? Math.max(0, now() - held.verifiedAt) : null;
		},
		version: () => holder.get()?.verified.ver ?? null,
	});
}

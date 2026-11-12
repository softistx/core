import { policySource } from '../source';
import { RemotePolicyError } from './errors';
import { createHolder } from './holder';
import { createKeys } from './keys';
import { pullSigned } from './pull';
import { loadStored, saveStored } from './stored';
import type {
	RemotePolicy,
	RemotePolicyLogger,
	RemotePolicyOptions,
} from './types';
import { verifyPolicyToken } from './verify';

const NOOP_LOGGER: RemotePolicyLogger = { info() {}, warn() {}, error() {} };

const wrap = (error: unknown) =>
	error instanceof RemotePolicyError
		? error
		: new RemotePolicyError('FETCH_FAILED', String(error), { cause: error });

/**
 * A `PolicySource` that pulls rules signed as a compact JWS, verifies them
 * against the publisher's keys and holds the last good copy. Any failure
 * keeps that copy serving and is reported through `onError`.
 */
export function remotePolicy(options: RemotePolicyOptions): RemotePolicy {
	if (Boolean(options.jwksUri) === Boolean(options.issuer)) {
		throw new TypeError(
			'remotePolicy: give exactly one of `jwksUri` and `issuer`',
		);
	}
	const fetchImpl = options.fetch ?? fetch;
	const now = options.now ?? Date.now;
	const logger = options.logger ?? NOOP_LOGGER;
	const issuer = options.issuer ? { issuer: options.issuer } : {};
	const keys = createKeys({
		fetch: fetchImpl,
		...(options.jwksUri ? { jwksUri: options.jwksUri } : {}),
		...issuer,
	});
	const holder = createHolder({
		now,
		logger,
		...(options.onChange ? { onChange: options.onChange } : {}),
	});

	const fail = (error: RemotePolicyError) => {
		logger.error(`remotePolicy: ${error.code}: ${error.message}`, {
			code: error.code,
		});
		try {
			options.onError?.(error);
		} catch (callbackError) {
			logger.error('remotePolicy: onError threw', {
				error: String(callbackError),
			});
		}
	};
	const verifyOptions = {
		typ: options.typ,
		audience: options.audience,
		...issuer,
	};

	const restore = async () => {
		if (!options.store) return;
		const found = await loadStored(options.store, {
			...verifyOptions,
			now,
			logger,
			fail,
		});
		if (found) holder.hold(found.verified, found.etag);
	};
	// A pull waits for the store, so a stored copy never replaces a newer pull.
	const restored = restore();

	const doPull = async (): Promise<boolean> => {
		try {
			await restored;
			const held = holder.get();
			const pulled = await pullSigned({
				url: options.url,
				fetch: fetchImpl,
				...(options.token !== undefined ? { token: options.token } : {}),
				...(held?.etag ? { etag: held.etag } : {}),
			});
			if (pulled.notModified) {
				holder.confirm();
				return false;
			}
			const verified = await verifyPolicyToken(
				pulled.jws,
				await keys.resolver(),
				{
					...verifyOptions,
					now: now(),
				},
			);
			if (held && verified.ver < held.verified.ver) {
				throw new RemotePolicyError(
					'STALE_VERSION',
					`ver ${verified.ver} is lower than the held ver ${held.verified.ver}`,
				);
			}
			const changed = holder.hold(verified, pulled.etag);
			const jwks = keys.jwks();
			if (changed && options.store && jwks) {
				const { jws, etag } = pulled;
				await saveStored(
					options.store,
					{ jws, jwks, ...(etag ? { etag } : {}) },
					fail,
				);
			}
			return changed;
		} catch (error) {
			fail(wrap(error));
			return false;
		}
	};

	let inFlight: Promise<boolean> | undefined;
	const refresh = (): Promise<boolean> => {
		inFlight ??= doPull().finally(() => {
			inFlight = undefined;
		});
		return inFlight;
	};
	void refresh();

	const timer = setInterval(() => void refresh(), options.intervalMs ?? 60_000);
	timer.unref();

	const source = policySource({
		current: () => holder.get()?.verified.policy ?? null,
		subscribe: holder.subscribe,
	});
	return Object.assign(source, {
		ready: holder.ready,
		refresh,
		stop: () => clearInterval(timer),
		age: () => {
			const held = holder.get();
			return held ? now() - held.verifiedAt : null;
		},
		version: () => holder.get()?.verified.ver ?? null,
	});
}

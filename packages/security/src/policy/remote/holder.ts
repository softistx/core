import type { CompiledPolicy } from '../compile';
import type { RemotePolicyLogger } from './types';
import type { Verified } from './verify';

export interface Held {
	verified: Verified;
	jws: string;
	verifiedAt: number;
	etag?: string;
	/**
	 * Restored from the store and not yet verified with the live keys. It
	 * serves, but sets no `ver` floor and is replaced by the first live token.
	 */
	provisional: boolean;
}

export interface HoldMeta {
	jws: string;
	etag?: string;
	provisional?: boolean;
	verifiedAt?: number;
}

export interface HoldResult {
	changed: boolean;
	store: boolean;
}

export interface HolderOptions {
	now: () => number;
	logger: RemotePolicyLogger;
	onChange?: (info: { ver: number; previousVer: number | null }) => void;
}

export type Holder = ReturnType<typeof createHolder>;

/** The held policy, its subscribers and the `ready` latch. */
export function createHolder(options: HolderOptions) {
	const listeners = new Set<(policy: CompiledPolicy) => void>();
	let held: Held | null = null;
	let markReady!: () => void;
	const ready = new Promise<void>((resolve) => {
		markReady = resolve;
	});

	function notify(verified: Verified, previousVer: number | null) {
		const { logger } = options;
		logger.info('remotePolicy: policy accepted', {
			ver: verified.ver,
			...(verified.schema ? { schema: verified.schema } : {}),
		});
		for (const listener of [...listeners]) {
			try {
				listener(verified.policy);
			} catch (error) {
				logger.error('remotePolicy: a subscriber threw', {
					error: String(error),
				});
			}
		}
		try {
			options.onChange?.({ ver: verified.ver, previousVer });
		} catch (error) {
			logger.error('remotePolicy: onChange threw', { error: String(error) });
		}
	}

	function replace(verified: Verified, meta: HoldMeta): void {
		held = {
			verified,
			jws: meta.jws,
			verifiedAt: meta.verifiedAt ?? options.now(),
			provisional: meta.provisional === true,
			...(meta.etag ? { etag: meta.etag } : {}),
		};
		markReady();
	}

	return {
		ready,
		get: () => held,
		/**
		 * Holds `verified`. `changed` is true when the served rules changed;
		 * `store` when the copy to keep on disk changed. A live token replaces a
		 * provisional copy whatever its `ver`. An equal `ver` keeps the held
		 * rules; a re-signed token (another `jws`) still replaces the held
		 * token and its `exp`, so the store keeps a copy that has not expired.
		 */
		hold(verified: Verified, meta: HoldMeta): HoldResult {
			const previous = held;
			const previousVer = previous?.verified.ver ?? null;
			if (previous && !previous.provisional && previousVer === verified.ver) {
				const resigned = previous.jws !== meta.jws;
				if (resigned) {
					previous.jws = meta.jws;
					previous.verified = { ...verified, policy: previous.verified.policy };
				}
				if (meta.etag) previous.etag = meta.etag;
				else delete previous.etag;
				previous.verifiedAt = options.now();
				return { changed: false, store: resigned };
			}
			replace(verified, meta);
			if (previous?.provisional && previous.jws === meta.jws) {
				return { changed: false, store: true };
			}
			notify(verified, previousVer);
			return { changed: true, store: true };
		},
		/** The provisional copy verified against the live keys: it now sets the floor. */
		promote() {
			if (held) held.provisional = false;
		},
		/** Drops a provisional copy that the live keys refuse. */
		drop() {
			held = null;
		},
		confirm() {
			if (held) held.verifiedAt = options.now();
		},
		subscribe(listener: (policy: CompiledPolicy) => void) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
	};
}

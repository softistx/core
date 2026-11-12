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
		 * Holds `verified`; true when the served rules changed. A live token
		 * replaces a provisional copy whatever its `ver`; an equal `ver` keeps
		 * the held rules and refreshes only the etag and the verification time.
		 */
		hold(verified: Verified, meta: HoldMeta): boolean {
			const previous = held;
			const previousVer = previous?.verified.ver ?? null;
			if (previous && !previous.provisional && previousVer === verified.ver) {
				if (meta.etag) previous.etag = meta.etag;
				else delete previous.etag;
				previous.verifiedAt = options.now();
				return false;
			}
			replace(verified, meta);
			if (previous?.provisional && previous.jws === meta.jws) return false;
			notify(verified, previousVer);
			return true;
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

import type { CompiledPolicy } from '../compile';
import type { RemotePolicyLogger } from './types';
import type { Verified } from './verify';

export interface Held {
	verified: Verified;
	verifiedAt: number;
	etag?: string;
}

export interface HolderOptions {
	now: () => number;
	logger: RemotePolicyLogger;
	onChange?: (info: { ver: number; previousVer: number | null }) => void;
}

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

	return {
		ready,
		get: () => held,
		/** Holds `verified`; true when its `ver` differs from the held one. */
		hold(verified: Verified, etag?: string): boolean {
			const previousVer = held?.verified.ver ?? null;
			held = { verified, verifiedAt: options.now(), ...(etag ? { etag } : {}) };
			markReady();
			if (previousVer === verified.ver) return false;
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

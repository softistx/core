import type { CompiledPolicy } from '../compile';
import { RemotePolicyError } from './errors';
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

export type Listener = (policy: CompiledPolicy | null) => void;

export interface HolderOptions {
	now: () => number;
	logger: RemotePolicyLogger;
	/** How far past `exp` a held copy still serves; beyond it, it is withdrawn. */
	maxStaleMs: number;
	onChange?: (info: { ver: number; previousVer: number | null }) => void;
	/** Called when a held copy is withdrawn for being too far past its `exp`. */
	onExpired?: (error: RemotePolicyError) => void;
}

export type Holder = ReturnType<typeof createHolder>;

function tell(
	listeners: Set<Listener>,
	policy: CompiledPolicy | null,
	logger: RemotePolicyLogger,
) {
	for (const listener of [...listeners]) {
		try {
			listener(policy);
		} catch (error) {
			logger.error('remotePolicy: a subscriber threw', {
				error: String(error),
			});
		}
	}
}

/**
 * An equal `ver` keeps the held rules. A token with identical rules (a
 * re-signing) replaces the held token and its `exp`; other rules under the
 * same `ver` are refused as `CLAIMS`, since the publisher must bump `ver`.
 */
function refreshEqual(
	previous: Held,
	verified: Verified,
	meta: HoldMeta,
	now: number,
): HoldResult {
	if (previous.verified.fingerprint !== verified.fingerprint) {
		throw new RemotePolicyError(
			'CLAIMS',
			`ver ${verified.ver} is already held with different rules: the publisher must bump ver`,
		);
	}
	const resigned = previous.jws !== meta.jws;
	if (resigned) {
		previous.jws = meta.jws;
		previous.verified = { ...verified, policy: previous.verified.policy };
	}
	if (meta.etag) previous.etag = meta.etag;
	else delete previous.etag;
	previous.verifiedAt = now;
	return { changed: false, store: resigned };
}

/** The highest live-verified `ver` and the fingerprint of the rules that set it. */
interface Floor {
	ver: number;
	fingerprint: string | null;
}

function raiseFloor(floor: Floor, verified: Verified) {
	if (verified.ver < floor.ver) return;
	floor.ver = verified.ver;
	floor.fingerprint = verified.fingerprint;
}

/** After a withdrawal, a token at the floor's `ver` must carry the floor's rules. */
function assertFloorRules(floor: Floor, verified: Verified) {
	if (
		floor.ver > 0 &&
		verified.ver === floor.ver &&
		verified.fingerprint !== floor.fingerprint
	) {
		throw new RemotePolicyError(
			'CLAIMS',
			`ver ${verified.ver} was held with different rules before its withdrawal: the publisher must bump ver`,
		);
	}
}

function newHeld(verified: Verified, meta: HoldMeta, now: number): Held {
	return {
		verified,
		jws: meta.jws,
		verifiedAt: meta.verifiedAt ?? now,
		provisional: meta.provisional === true,
		...(meta.etag ? { etag: meta.etag } : {}),
	};
}

/** Seconds past `exp` of a held copy beyond `maxStaleMs`, or null while it still serves. */
function pastBound(held: Held, options: HolderOptions): number | null {
	const exp = held.verified.exp ?? held.verified.iat;
	const past = options.now() - exp * 1000;
	return past > options.maxStaleMs ? Math.round(past / 1000) : null;
}

function announce(
	listeners: Set<Listener>,
	options: HolderOptions,
	verified: Verified,
	previousVer: number | null,
) {
	const { logger } = options;
	logger.info('remotePolicy: policy accepted', {
		ver: verified.ver,
		...(verified.schema ? { schema: verified.schema } : {}),
	});
	tell(listeners, verified.policy, logger);
	try {
		options.onChange?.({ ver: verified.ver, previousVer });
	} catch (error) {
		logger.error('remotePolicy: onChange threw', { error: String(error) });
	}
}

/** The held policy, its subscribers and the `ready` latch. */
export function createHolder(options: HolderOptions) {
	const listeners = new Set<Listener>();
	let held: Held | null = null;
	// The highest `ver` a live-verified token has had, with its rules. It
	// survives a withdrawal, so an older token cannot roll the rules back; a
	// refused copy never sets it.
	const floor: Floor = { ver: 0, fingerprint: null };
	let markReady!: () => void;
	const ready = new Promise<void>((resolve) => {
		markReady = resolve;
	});

	function withdraw() {
		if (!held) return;
		held = null;
		tell(listeners, null, options.logger);
	}

	return {
		ready,
		get: () => held,
		/**
		 * Holds `verified`. `changed` is true when the served rules changed;
		 * `store` when the copy to keep on disk changed. A live token replaces a
		 * provisional copy whatever its `ver`. An equal `ver` is `refreshEqual`.
		 */
		hold(verified: Verified, meta: HoldMeta): HoldResult {
			const previous = held;
			const previousVer = previous?.verified.ver ?? null;
			if (previous && !previous.provisional && previousVer === verified.ver) {
				return refreshEqual(previous, verified, meta, options.now());
			}
			if (!previous && meta.provisional !== true) {
				assertFloorRules(floor, verified);
			}
			held = newHeld(verified, meta, options.now());
			if (!held.provisional) raiseFloor(floor, verified);
			markReady();
			if (previous?.provisional && previous.jws === meta.jws) {
				return { changed: false, store: true };
			}
			announce(listeners, options, verified, previousVer);
			return { changed: true, store: true };
		},
		/**
		 * The provisional copy verified against the live keys: it now sets the
		 * floor. Its stored ETag is forgotten, so the next pull is unconditional.
		 */
		promote() {
			if (!held) return;
			held.provisional = false;
			raiseFloor(floor, held.verified);
			delete held.etag;
		},
		/** Withdraws a provisional copy that the live keys refuse; subscribers hear `null`. */
		drop: withdraw,
		/** Withdraws the held copy once it is past `exp + maxStaleMs`; true when it did. */
		expire(): boolean {
			const past = held ? pastBound(held, options) : null;
			if (past === null) return false;
			withdraw();
			options.onExpired?.(
				new RemotePolicyError(
					'STORE',
					`the held policy is ${past}s past its expiry, beyond maxStaleMs: withdrawn`,
				),
			);
			return true;
		},
		/** The `ver` below which a pulled token is refused as a rollback. */
		floor: () => floor.ver,
		confirm() {
			if (held) held.verifiedAt = options.now();
		},
		subscribe(listener: Listener) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
	};
}

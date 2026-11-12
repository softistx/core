import { RemotePolicyError } from './errors';
import type { Holder } from './holder';
import type { Keys } from './keys';
import { pullSigned } from './pull';
import { saveStored } from './stored';
import type { PolicyStore } from './types';
import { verifyPolicyToken } from './verify';

/** Everything one pull needs; no behaviour of its own. */
export interface CycleContext {
	url: string;
	token?: string | (() => string | Promise<string>);
	typ: string;
	audience: string;
	issuer?: string;
	timeoutMs: number;
	fetch: typeof fetch;
	now: () => number;
	keys: Keys;
	holder: Holder;
	store?: PolicyStore;
	fail: (error: RemotePolicyError) => void;
	/** Aborted by `stop()`: nothing is held, notified or written after it. */
	signal: AbortSignal;
	/** Settles when the store has been read. */
	restored: Promise<void>;
}

const wrap = (error: unknown) =>
	error instanceof RemotePolicyError
		? error
		: new RemotePolicyError('FETCH_FAILED', String(error), { cause: error });

/** A signal that aborts on `parent` or after `ms`; `clear()` frees its timer. */
function withTimeout(parent: AbortSignal, ms: number) {
	const controller = new AbortController();
	const abort = () => controller.abort(parent.reason);
	if (parent.aborted) abort();
	else parent.addEventListener('abort', abort, { once: true });
	const timer = setTimeout(
		() => controller.abort(new Error(`timed out after ${ms}ms`)),
		ms,
	);
	return {
		signal: controller.signal,
		clear() {
			clearTimeout(timer);
			parent.removeEventListener('abort', abort);
		},
	};
}

/** One pull, verify, hold and store cycle. Never throws; true when the rules changed. */
export async function pullOnce(ctx: CycleContext): Promise<boolean> {
	const timeout = withTimeout(ctx.signal, ctx.timeoutMs);
	try {
		await ctx.restored;
		if (ctx.signal.aborted) return false;
		const held = ctx.holder.get();
		const pulled = await pullSigned({
			url: ctx.url,
			fetch: ctx.fetch,
			signal: timeout.signal,
			...(ctx.token !== undefined ? { token: ctx.token } : {}),
			// A provisional copy is never confirmed by a 304: it must be re-verified live.
			...(held && !held.provisional && held.etag ? { etag: held.etag } : {}),
		});
		if (ctx.signal.aborted) return false;
		if (pulled.notModified) {
			ctx.holder.confirm();
			return false;
		}
		const verified = await verifyPolicyToken(
			pulled.jws,
			await ctx.keys.resolver(),
			{
				typ: ctx.typ,
				audience: ctx.audience,
				now: ctx.now(),
				...(ctx.issuer ? { issuer: ctx.issuer } : {}),
			},
		);
		if (ctx.signal.aborted) return false;
		if (held && !held.provisional && verified.ver < held.verified.ver) {
			throw new RemotePolicyError(
				'STALE_VERSION',
				`ver ${verified.ver} is lower than the held ver ${held.verified.ver}`,
			);
		}
		const changed = ctx.holder.hold(verified, {
			jws: pulled.jws,
			...(pulled.etag ? { etag: pulled.etag } : {}),
		});
		const jwks = ctx.keys.jwks();
		if ((changed || held?.provisional) && ctx.store && jwks) {
			const { jws, etag } = pulled;
			await saveStored(
				ctx.store,
				{ jws, jwks, ...(etag ? { etag } : {}) },
				ctx.fail,
			);
		}
		return changed;
	} catch (error) {
		if (!ctx.signal.aborted) ctx.fail(wrap(error));
		return false;
	} finally {
		timeout.clear();
	}
}

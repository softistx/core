import type { JWTVerifyGetKey } from 'jose';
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

/**
 * A provisional copy is checked against the live keys once they load: it is
 * promoted (its `ver` becomes the floor) or, when they refuse it, dropped.
 */
async function settleProvisional(ctx: CycleContext, getKey: JWTVerifyGetKey) {
	const held = ctx.holder.get();
	if (!held?.provisional) return;
	try {
		await verifyPolicyToken(held.jws, getKey, {
			typ: ctx.typ,
			audience: ctx.audience,
			now: ctx.now(),
			ignoreExpiry: true,
			...(ctx.issuer ? { issuer: ctx.issuer } : {}),
		});
		ctx.holder.promote();
	} catch (error) {
		// Only a real refusal drops the copy; any other fault keeps it provisional.
		if (
			!(error instanceof RemotePolicyError) ||
			!['SIGNATURE', 'CLAIMS', 'RULES_REFUSED'].includes(error.code)
		) {
			throw error;
		}
		ctx.holder.drop();
		ctx.fail(
			new RemotePolicyError(
				'STORE',
				`the stored policy is refused by the live keys: ${error.message}`,
				{ cause: error },
			),
		);
	}
}

/** One pull, verify, hold and store cycle. Never throws; true when the rules changed. */
export async function pullOnce(ctx: CycleContext): Promise<boolean> {
	const timeout = withTimeout(ctx.signal, ctx.timeoutMs);
	try {
		await ctx.restored;
		if (ctx.signal.aborted) return false;
		const getKey = await ctx.keys.resolver();
		await settleProvisional(ctx, getKey);
		if (ctx.signal.aborted) return false;
		const held = ctx.holder.get();
		const etag = held && !held.provisional ? held.etag : undefined;
		const pulled = await pullSigned({
			url: ctx.url,
			fetch: ctx.fetch,
			signal: timeout.signal,
			...(ctx.token !== undefined ? { token: ctx.token } : {}),
			// A provisional copy is never confirmed by a 304: it must be re-verified live.
			...(etag ? { etag } : {}),
		});
		if (ctx.signal.aborted) return false;
		if (pulled.notModified) {
			if (!etag) {
				throw new RemotePolicyError(
					'HTTP_STATUS',
					`${ctx.url} answered 304 to a request without If-None-Match`,
				);
			}
			ctx.holder.confirm();
			return false;
		}
		const verified = await verifyPolicyToken(pulled.jws, getKey, {
			typ: ctx.typ,
			audience: ctx.audience,
			now: ctx.now(),
			...(ctx.issuer ? { issuer: ctx.issuer } : {}),
		});
		if (ctx.signal.aborted) return false;
		const floor = ctx.holder.floor();
		if (verified.ver < floor) {
			throw new RemotePolicyError(
				'STALE_VERSION',
				`ver ${verified.ver} is lower than the held ver ${floor}`,
			);
		}
		const result = ctx.holder.hold(verified, {
			jws: pulled.jws,
			...(pulled.etag ? { etag: pulled.etag } : {}),
		});
		const jwks = ctx.keys.jwks();
		if (result.store && ctx.store && jwks) {
			await saveStored(
				ctx.store,
				{
					jws: pulled.jws,
					jwks,
					...(pulled.etag ? { etag: pulled.etag } : {}),
				},
				ctx.fail,
			);
		}
		return result.changed;
	} catch (error) {
		if (!ctx.signal.aborted) ctx.fail(wrap(error));
		return false;
	} finally {
		timeout.clear();
		// Whatever the outcome, a copy past `maxStaleMs` stops serving.
		if (!ctx.signal.aborted) ctx.holder.expire();
	}
}

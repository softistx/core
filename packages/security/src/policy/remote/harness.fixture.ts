import { afterEach } from 'bun:test';
import type { RemotePolicyError } from './errors';
import {
	AUDIENCE,
	createPublisher,
	T0,
	TYP,
	URL_JWKS,
	URL_RULES,
} from './publisher.fixture';
import { remotePolicy } from './remote-policy';
import type { RemotePolicy, RemotePolicyOptions } from './types';

export const make = async (
	extra: Record<string, unknown> = {},
	setup?: (p: Awaited<ReturnType<typeof createPublisher>>) => Promise<void>,
	alg?: 'HS256',
) => {
	const publisher = await createPublisher(alg);
	if (setup) await setup(publisher);
	else await publisher.publish(1);
	const { wrapFetch, ...rest } = extra as {
		wrapFetch?: (inner: typeof fetch) => typeof fetch;
	};
	const errors: RemotePolicyError[] = [];
	const clock = { t: T0 };
	const policy = remotePolicy({
		url: URL_RULES,
		audience: AUDIENCE,
		typ: TYP,
		jwksUri: URL_JWKS,
		intervalMs: 3_600_000,
		fetch: wrapFetch ? wrapFetch(publisher.fetch) : publisher.fetch,
		now: () => clock.t,
		onError: (e) => errors.push(e),
		...(rest as Partial<RemotePolicyOptions>),
	});
	return { publisher, errors, clock, policy };
};
/** `ready` resolves at the first hold; this also waits for that pull to end. */
export const settled = async (p: RemotePolicy) => {
	await p.ready;
	await p.refresh();
};
const stops: RemotePolicy[] = [];
export const track = (p: RemotePolicy) => {
	stops.push(p);
	return p;
};
export const codes = (errors: RemotePolicyError[]): string[] =>
	errors.map((e) => e.code);

afterEach(() => {
	for (const p of stops.splice(0)) p.stop();
});

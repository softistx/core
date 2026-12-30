import { afterAll, describe, expect, it } from 'bun:test';
import { pullSigned } from './pull';

const seen: (string | null)[] = [];
const target = Bun.serve({
	port: 0,
	fetch: (request) => {
		seen.push(request.headers.get('authorization'));
		return new Response('jws');
	},
});
const publisher = Bun.serve({
	port: 0,
	fetch: (request) =>
		new URL(request.url).pathname === '/unchanged'
			? new Response(null, { status: 304 })
			: Response.redirect(`${target.url}stolen`, 307),
});
afterAll(async () => {
	await publisher.stop(true);
	await target.stop(true);
});

const pull = (path: string) =>
	pullSigned({
		url: `${publisher.url}${path}`,
		token: 'secret-token',
		fetch,
		signal: new AbortController().signal,
		timeoutMs: 2_000,
	});

describe('pullSigned: redirects', () => {
	it('fails on a 3xx without sending anything to its target', async () => {
		await expect(pull('rules')).rejects.toMatchObject({ code: 'FETCH_FAILED' });
		expect(seen).toEqual([]);
	});

	it('still reads a 304 as not modified', async () => {
		expect(await pull('unchanged')).toEqual({ notModified: true });
	});
});

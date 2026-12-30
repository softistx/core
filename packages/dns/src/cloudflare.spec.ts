import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { cloudflare } from './cloudflare';
import { DnsProviderError, type DnsProviderErrorCode } from './errors';
import type { DnsRecordInput } from './types';

const TOKEN = 'SENTINEL-token-9f8e7d6c5b4a';

interface Call {
	url: URL;
	init: RequestInit;
}

function fake(respond: (call: Call) => Response | Promise<Response> | Error): {
	fetch: typeof fetch;
	calls: Call[];
} {
	const calls: Call[] = [];
	const f = (async (input: string | URL | Request, init?: RequestInit) => {
		const call = { url: new URL(String(input)), init: init ?? {} };
		calls.push(call);
		const out = await respond(call);
		if (out instanceof Error) throw out;
		return out;
	}) as typeof fetch;
	return { fetch: f, calls };
}

const ok = (result: unknown, extra: object = {}) =>
	Response.json({ success: true, errors: [], result, ...extra });

const rec = (over: object = {}) => ({
	id: 'r1',
	name: 'example.com',
	type: 'A',
	content: '1.2.3.4',
	ttl: 300,
	proxied: false,
	...over,
});

async function failure(p: Promise<unknown>): Promise<DnsProviderError> {
	try {
		await p;
	} catch (e) {
		expect(e).toBeInstanceOf(DnsProviderError);
		return e as DnsProviderError;
	}
	throw new Error('expected a rejection');
}

describe('findZone', () => {
	test('asks the longest suffix first and stops at the first active zone', async () => {
		const { fetch, calls } = fake(({ url }) =>
			ok(
				url.searchParams.get('name') === 'example.co.uk'
					? [{ id: 'z1', name: 'example.co.uk', status: 'active' }]
					: [],
			),
		);
		const zone = await cloudflare({ token: TOKEN, fetch }).findZone(
			'a.b.example.co.uk',
		);
		expect(zone).toEqual({ id: 'z1', name: 'example.co.uk' });
		expect(calls.map((c) => c.url.searchParams.get('name'))).toEqual([
			'a.b.example.co.uk',
			'b.example.co.uk',
			'example.co.uk',
		]);
		expect(calls[0]?.url.searchParams.get('status')).toBe('active');
		expect(`${calls[0]?.url.origin}${calls[0]?.url.pathname}`).toBe(
			'https://api.cloudflare.com/client/v4/zones',
		);
	});

	test('prefers a delegated sub-zone over its parent', async () => {
		const zones = new Set(['example.com', 'sub.example.com']);
		const { fetch } = fake(({ url }) => {
			const n = url.searchParams.get('name') ?? '';
			return ok(zones.has(n) ? [{ id: `id-${n}`, name: n }] : []);
		});
		const p = cloudflare({ token: TOKEN, fetch });
		expect((await p.findZone('mx.sub.example.com')).id).toBe(
			'id-sub.example.com',
		);
		expect((await p.findZone('mx.example.com')).id).toBe('id-example.com');
	});

	test('NOT_FOUND when no suffix is a zone, never querying a bare TLD', async () => {
		const { fetch, calls } = fake(() => ok([]));
		const e = await failure(
			cloudflare({ token: TOKEN, fetch }).findZone('mail.nowhere.test'),
		);
		expect(e.code).toBe('NOT_FOUND');
		expect(calls.map((c) => c.url.searchParams.get('name'))).toEqual([
			'mail.nowhere.test',
			'nowhere.test',
		]);
	});

	test('INVALID for a single label', async () => {
		const { fetch, calls } = fake(() => ok([]));
		const e = await failure(
			cloudflare({ token: TOKEN, fetch }).findZone('com'),
		);
		expect(e.code).toBe('INVALID');
		expect(calls).toHaveLength(0);
	});

	test('sends the bearer token', async () => {
		const { fetch, calls } = fake(() => ok([{ id: 'z', name: 'a.com' }]));
		await cloudflare({ token: TOKEN, fetch }).findZone('a.com');
		const headers = calls[0]?.init.headers as Record<string, string>;
		expect(headers['Authorization']).toBe(`Bearer ${TOKEN}`);
		// A 3xx must not carry the token elsewhere.
		expect(calls[0]?.init.redirect).toBe('error');
	});
});

describe('listRecords', () => {
	test('walks every page and passes the filter', async () => {
		const { fetch, calls } = fake(({ url }) => {
			const page = Number(url.searchParams.get('page'));
			return ok([rec({ id: `r${page}` })], {
				result_info: { total_pages: 3 },
			});
		});
		const records = await cloudflare({ token: TOKEN, fetch }).listRecords(
			'z1',
			{
				name: 'example.com',
				type: 'A',
			},
		);
		expect(records.map((r) => r.id)).toEqual(['r1', 'r2', 'r3']);
		expect(calls).toHaveLength(3);
		expect(calls[0]?.url.pathname).toBe('/client/v4/zones/z1/dns_records');
		expect(calls[0]?.url.searchParams.get('name')).toBe('example.com');
		expect(calls[0]?.url.searchParams.get('type')).toBe('A');
		expect(calls[0]?.url.searchParams.get('per_page')).toBe('100');
	});

	test('maps priority, proxied and data', async () => {
		const { fetch } = fake(() =>
			ok([
				rec({ type: 'MX', content: 'mx.example.com', priority: 10 }),
				rec({ id: 'r2', type: 'SRV', data: { port: 25, target: 't' } }),
			]),
		);
		const [mx, srv] = await cloudflare({ token: TOKEN, fetch }).listRecords(
			'z',
		);
		expect(mx?.priority).toBe(10);
		expect(srv?.data).toEqual({ port: 25, target: 't' });
	});
});

describe('createRecord and updateRecord', () => {
	const input: DnsRecordInput = {
		name: 'example.com',
		type: 'A',
		content: '1.2.3.4',
		ttl: 300,
	};

	test('create POSTs the body with proxied false by default', async () => {
		const { fetch, calls } = fake(() => ok(rec()));
		const out = await cloudflare({ token: TOKEN, fetch }).createRecord(
			'z1',
			input,
		);
		expect(out.id).toBe('r1');
		expect(calls[0]?.init.method).toBe('POST');
		expect(JSON.parse(String(calls[0]?.init.body))).toEqual({
			name: 'example.com',
			type: 'A',
			content: '1.2.3.4',
			ttl: 300,
			proxied: false,
		});
	});

	test('MX carries its priority and no proxied flag', async () => {
		const { fetch, calls } = fake(() => ok(rec({ type: 'MX' })));
		await cloudflare({ token: TOKEN, fetch }).createRecord('z', {
			name: 'example.com',
			type: 'MX',
			content: 'mx.example.com',
			ttl: 1,
			priority: 10,
		});
		const body = JSON.parse(String(calls[0]?.init.body));
		expect(body.priority).toBe(10);
		expect('proxied' in body).toBe(false);
	});

	test('SRV and CAA send data and no content', async () => {
		const { fetch, calls } = fake(() => ok(rec({ type: 'CAA' })));
		await cloudflare({ token: TOKEN, fetch }).createRecord('z', {
			name: 'example.com',
			type: 'CAA',
			content: '',
			ttl: 1,
			data: { flags: 0, tag: 'issue', value: 'letsencrypt.org' },
		});
		const body = JSON.parse(String(calls[0]?.init.body));
		expect(body.data).toEqual({
			flags: 0,
			tag: 'issue',
			value: 'letsencrypt.org',
		});
		expect('content' in body).toBe(false);
	});

	test('a long TXT (DKIM) is split in quoted chunks of 255', async () => {
		const { fetch, calls } = fake(() => ok(rec({ type: 'TXT' })));
		const long = `v=DKIM1; k=rsa; p=${'A'.repeat(400)}`;
		await cloudflare({ token: TOKEN, fetch }).createRecord('z', {
			name: 's._domainkey.example.com',
			type: 'TXT',
			content: long,
			ttl: 1,
		});
		const { content } = JSON.parse(String(calls[0]?.init.body)) as {
			content: string;
		};
		const chunks = [...content.matchAll(/"([^"]*)"/g)].map((m) => m[1] ?? '');
		expect(chunks.length).toBe(2);
		expect(chunks.every((c) => c.length <= 255)).toBe(true);
		expect(chunks.join('')).toBe(long);
	});

	test('a short TXT is sent as is', async () => {
		const { fetch, calls } = fake(() => ok(rec({ type: 'TXT' })));
		await cloudflare({ token: TOKEN, fetch }).createRecord('z', {
			name: 'example.com',
			type: 'TXT',
			ttl: 1,
			content: 'v=spf1 mx -all',
		});
		expect(JSON.parse(String(calls[0]?.init.body)).content).toBe(
			'v=spf1 mx -all',
		);
	});

	test('a pre-quoted TXT is accepted and reads back plain', async () => {
		const rows: Record<string, unknown>[] = [];
		const { fetch } = fake(({ init }) => {
			if (init.method === 'POST') {
				const row = { id: `r${rows.length}`, ...JSON.parse(String(init.body)) };
				rows.push(row);
				return ok(row);
			}
			return ok(rows);
		});
		const p = cloudflare({ token: TOKEN, fetch });
		const base = { name: 'example.com', type: 'TXT', ttl: 1 } as const;
		const one = await p.createRecord('z', {
			...base,
			content: '"already quoted"',
		});
		const two = await p.createRecord('z', { ...base, content: '"a" "b"' });
		expect(one.content).toBe('already quoted');
		expect(two.content).toBe('ab');
		const listed = await p.listRecords('z');
		expect(listed.map((r) => r.content)).toEqual(['already quoted', 'ab']);
	});

	test('update PUTs to the record and honours proxied: true', async () => {
		const { fetch, calls } = fake(() => ok(rec({ proxied: true })));
		await cloudflare({ token: TOKEN, fetch }).updateRecord('z 1', 'r/1', {
			...input,
			proxied: true,
		});
		expect(calls[0]?.init.method).toBe('PUT');
		expect(calls[0]?.url.pathname).toBe(
			'/client/v4/zones/z%201/dns_records/r%2F1',
		);
		expect(JSON.parse(String(calls[0]?.init.body)).proxied).toBe(true);
	});

	test('the provider has no delete', () => {
		const p = cloudflare({ token: TOKEN, fetch: fake(() => ok([])).fetch });
		expect(Object.keys(p).sort()).toEqual([
			'createRecord',
			'findZone',
			'listRecords',
			'updateRecord',
		]);
	});

	test('empty ids are INVALID without a call', async () => {
		const { fetch, calls } = fake(() => ok(rec()));
		const p = cloudflare({ token: TOKEN, fetch });
		expect((await failure(p.updateRecord('z', '', input))).code).toBe(
			'INVALID',
		);
		expect((await failure(p.listRecords(''))).code).toBe('INVALID');
		expect(calls).toHaveLength(0);
	});
});

describe('errors by status', () => {
	const cases: [number, DnsProviderErrorCode][] = [
		[401, 'AUTH'],
		[403, 'AUTH'],
		[404, 'NOT_FOUND'],
		[400, 'INVALID'],
		[409, 'INVALID'],
		[422, 'INVALID'],
		[500, 'UNAVAILABLE'],
		[503, 'UNAVAILABLE'],
	];
	for (const [status, code] of cases) {
		test(`${status} -> ${code}`, async () => {
			const { fetch } = fake(
				() =>
					new Response(
						JSON.stringify({
							success: false,
							errors: [{ code: 9109, message: 'Invalid access token' }],
						}),
						{ status },
					),
			);
			const e = await failure(
				cloudflare({ token: TOKEN, fetch }).listRecords('z'),
			);
			expect(e.code).toBe(code);
			expect(e.status).toBe(status);
			expect(e.providerCodes).toEqual([9109]);
			expect(e.message).toContain('Invalid access token');
		});
	}

	test('429 carries Retry-After in seconds', async () => {
		const { fetch } = fake(
			() =>
				new Response('{}', { status: 429, headers: { 'Retry-After': '17' } }),
		);
		const e = await failure(
			cloudflare({ token: TOKEN, fetch }).listRecords('z'),
		);
		expect(e.code).toBe('RATE_LIMITED');
		expect(e.retryAfter).toBe(17);
	});

	test('429 with an HTTP date, and with none', async () => {
		const date = new Date(Date.now() + 30_000).toUTCString();
		const a = fake(
			() =>
				new Response('{}', { status: 429, headers: { 'Retry-After': date } }),
		);
		const e = await failure(
			cloudflare({ token: TOKEN, fetch: a.fetch }).listRecords('z'),
		);
		expect(e.retryAfter).toBeGreaterThan(20);
		expect(e.retryAfter).toBeLessThanOrEqual(30);
		const b = fake(() => new Response('{}', { status: 429 }));
		const e2 = await failure(
			cloudflare({ token: TOKEN, fetch: b.fetch }).listRecords('z'),
		);
		expect(e2.retryAfter).toBeUndefined();
	});

	test('a network error is UNAVAILABLE', async () => {
		const { fetch } = fake(() => new TypeError('fetch failed'));
		const e = await failure(
			cloudflare({ token: TOKEN, fetch }).listRecords('z'),
		);
		expect(e.code).toBe('UNAVAILABLE');
		expect(e.status).toBeUndefined();
	});

	test('a 200 that is not JSON is UNAVAILABLE', async () => {
		const { fetch } = fake(() => new Response('<html>', { status: 200 }));
		const e = await failure(
			cloudflare({ token: TOKEN, fetch }).listRecords('z'),
		);
		expect(e.code).toBe('UNAVAILABLE');
	});

	test('a 200 with success:false is INVALID', async () => {
		const { fetch } = fake(() =>
			Response.json({ success: false, errors: [{ code: 1, message: 'nope' }] }),
		);
		const e = await failure(
			cloudflare({ token: TOKEN, fetch }).listRecords('z'),
		);
		expect(e.code).toBe('INVALID');
	});

	test('a timeout is UNAVAILABLE', async () => {
		const { fetch } = fake(
			({ init }) =>
				new Promise<Response>((_, reject) => {
					init.signal?.addEventListener('abort', () =>
						reject(new Error('aborted')),
					);
				}) as unknown as Response,
		);
		const e = await failure(
			cloudflare({ token: TOKEN, fetch, timeout: 20 }).listRecords('z'),
		);
		expect(e.code).toBe('UNAVAILABLE');
	});

	test('the caller signal aborts the call', async () => {
		const { fetch } = fake(
			({ init }) =>
				new Promise<Response>((_, reject) => {
					init.signal?.addEventListener('abort', () =>
						reject(new Error('aborted')),
					);
				}) as unknown as Response,
		);
		const ctl = new AbortController();
		const p = cloudflare({
			token: TOKEN,
			fetch,
			signal: ctl.signal,
		}).listRecords('z');
		ctl.abort();
		expect((await failure(p)).code).toBe('UNAVAILABLE');
	});

	test('an empty token is refused at construction', () => {
		expect(() => cloudflare({ token: ' ' })).toThrow(DnsProviderError);
	});
});

describe('the token never leaks', () => {
	const everything = (e: DnsProviderError) =>
		[
			e.message,
			e.stack ?? '',
			JSON.stringify(e),
			JSON.stringify(e, Object.getOwnPropertyNames(e)),
			String(e.cause ?? ''),
			String(e),
		].join('\n');

	const scenarios: [string, () => Response | Error][] = [
		['401', () => new Response('{}', { status: 401 })],
		[
			'403 whose message echoes the token',
			() =>
				Response.json(
					{
						success: false,
						errors: [{ code: 1, message: `bad Bearer ${TOKEN} given` }],
					},
					{ status: 403 },
				),
		],
		[
			'429',
			() =>
				new Response('{}', { status: 429, headers: { 'Retry-After': '3' } }),
		],
		['500', () => new Response('x', { status: 500 })],
		[
			'network error that echoes the request',
			() => new Error(`connect failed, Authorization: Bearer ${TOKEN}`),
		],
	];
	for (const [label, respond] of scenarios) {
		test(label, async () => {
			const { fetch } = fake(() => respond());
			const e = await failure(
				cloudflare({ token: TOKEN, fetch }).listRecords('z'),
			);
			expect(everything(e)).not.toContain(TOKEN);
			expect(e.cause).toBeUndefined();
			expect(Object.values(e as object).join()).not.toContain('Bearer');
		});
	}

	test('a failed findZone for a name containing the token is scrubbed', async () => {
		const { fetch } = fake(() => ok([]));
		const e = await failure(
			cloudflare({ token: 'secret', fetch }).findZone('secret.example.test'),
		);
		expect(e.message).not.toContain('secret.');
	});

	test('the provider object does not hold the token as a property', () => {
		const p = cloudflare({ token: TOKEN, fetch: fake(() => ok([])).fetch });
		expect(JSON.stringify(p)).not.toContain(TOKEN);
	});
});

describe('against an in-process fake Cloudflare', () => {
	let server: ReturnType<typeof Bun.serve>;
	let mode: 'ok' | '403' | '429' | '503' = 'ok';
	const seen: { auth: string | null; path: string }[] = [];

	beforeAll(() => {
		server = Bun.serve({
			port: 0,
			fetch(req) {
				const url = new URL(req.url);
				seen.push({
					auth: req.headers.get('authorization'),
					path: url.pathname,
				});
				if (mode === '403')
					return Response.json(
						{ success: false, errors: [{ code: 9109, message: 'Forbidden' }] },
						{ status: 403 },
					);
				if (mode === '429')
					return new Response('{}', {
						status: 429,
						headers: { 'Retry-After': '5' },
					});
				if (mode === '503') return new Response('down', { status: 503 });
				const page = Number(url.searchParams.get('page') ?? '1');
				return Response.json({
					success: true,
					errors: [],
					result: [rec({ id: `p${page}` })],
					result_info: { total_pages: 3, page },
				});
			},
		});
	});
	afterAll(() => server.stop(true));

	// The base URL is fixed in the package; the test points the transport at the fake.
	const toFake = ((input: string | URL | Request, init?: RequestInit) => {
		const u = new URL(String(input));
		return fetch(
			`http://localhost:${server.port}${u.pathname}${u.search}`,
			init,
		);
	}) as typeof fetch;

	test('paginates over HTTP', async () => {
		mode = 'ok';
		const records = await cloudflare({
			token: TOKEN,
			fetch: toFake,
		}).listRecords('z1');
		expect(records.map((r) => r.id)).toEqual(['p1', 'p2', 'p3']);
		expect(seen.at(-1)?.auth).toBe(`Bearer ${TOKEN}`);
		expect(seen.at(-1)?.path).toBe('/client/v4/zones/z1/dns_records');
	});

	test('403, 429 and 503 map to codes', async () => {
		const p = cloudflare({ token: TOKEN, fetch: toFake });
		mode = '403';
		expect((await failure(p.listRecords('z'))).code).toBe('AUTH');
		mode = '429';
		const limited = await failure(p.listRecords('z'));
		expect(limited.code).toBe('RATE_LIMITED');
		expect(limited.retryAfter).toBe(5);
		mode = '503';
		expect((await failure(p.listRecords('z'))).code).toBe('UNAVAILABLE');
	});
});

describe('malformed success body', () => {
	test('createRecord throws a DnsProviderError, not a TypeError', async () => {
		const dns = cloudflare({
			token: 'tok',
			fetch: (async () =>
				new Response(JSON.stringify({ success: true }), {
					status: 200,
					headers: { 'content-type': 'application/json' },
				})) as unknown as typeof fetch,
		});
		const err = await dns
			.createRecord('z', {
				name: 'a.com',
				type: 'A',
				content: '1.1.1.1',
				ttl: 1,
			})
			.catch((e) => e);
		expect(err).toBeInstanceOf(DnsProviderError);
		expect(err.code).toBe('UNAVAILABLE');
	});
});

describe('unexpected bodies are DnsProviderErrors', () => {
	const bodies: [string, string][] = [
		['a null body', 'null'],
		['an array body', '[]'],
		['a primitive body', '42'],
	];
	const run = (
		name: string,
		call: (p: ReturnType<typeof cloudflare>) => Promise<unknown>,
		raw: string,
	) =>
		test(name, async () => {
			const { fetch } = fake(() => new Response(raw, { status: 200 }));
			const err = await failure(call(cloudflare({ token: TOKEN, fetch })));
			expect(err.code).toBe('UNAVAILABLE');
		});
	const input = {
		name: 'a.com',
		type: 'A',
		content: '1.1.1.1',
		ttl: 1,
	} as const;
	const methods: [
		string,
		(p: ReturnType<typeof cloudflare>) => Promise<unknown>,
	][] = [
		['findZone', (p) => p.findZone('example.com')],
		['listRecords', (p) => p.listRecords('z')],
		['createRecord', (p) => p.createRecord('z', input)],
		['updateRecord', (p) => p.updateRecord('z', 'r', input)],
	];
	for (const [m, call] of methods) {
		for (const [label, raw] of bodies) run(`${m}: ${label}`, call, raw);
		for (const [label, result] of [
			['an object result', '{}'],
			['a null row', '[null]'],
			['a row without id', '[{"name":"x"}]'],
		] as const) {
			if (m === 'createRecord' || m === 'updateRecord') continue;
			run(`${m}: ${label}`, call, `{"success":true,"result":${result}}`);
		}
	}
});

describe('findZone and listRecords details', () => {
	test('findZone asks for 5 zones per page and reads the first', async () => {
		const { fetch, calls } = fake(() =>
			ok([
				{ id: 'z1', name: 'example.com' },
				{ id: 'z2', name: 'other.com' },
			]),
		);
		const zone = await cloudflare({ token: TOKEN, fetch }).findZone(
			'example.com',
		);
		expect(zone.id).toBe('z1');
		expect(calls[0]?.url.searchParams.get('per_page')).toBe('5');
	});

	test('listRecords fails when there are more pages than it reads', async () => {
		const { fetch, calls } = fake(() =>
			ok([rec()], { result_info: { total_pages: 250 } }),
		);
		const err = await failure(
			cloudflare({ token: TOKEN, fetch }).listRecords('z'),
		);
		expect(err.code).toBe('UNAVAILABLE');
		expect(err.message).toContain('250');
		expect(err.message).toContain('200');
		expect(calls).toHaveLength(200);
	});

	test('without result_info a full page means keep reading', async () => {
		const { fetch, calls } = fake(({ url }) => {
			const page = Number(url.searchParams.get('page'));
			const n = page === 1 ? 100 : 3;
			return ok(
				Array.from({ length: n }, (_, i) => rec({ id: `p${page}-${i}` })),
			);
		});
		const records = await cloudflare({ token: TOKEN, fetch }).listRecords('z');
		expect(records).toHaveLength(103);
		expect(calls).toHaveLength(2);
	});
});

describe('TXT round trip', () => {
	// A fake zone that stores TXT like Cloudflare: quoted when chunked.
	function store() {
		const rows: Record<string, unknown>[] = [];
		const { fetch } = fake(({ init }) => {
			if (init.method === 'POST') {
				const body = JSON.parse(String(init.body)) as { content: string };
				const row = { id: `r${rows.length}`, ...body, proxied: undefined };
				rows.push(row);
				return ok(row);
			}
			return ok(rows, { result_info: { total_pages: 1 } });
		});
		return cloudflare({ token: TOKEN, fetch });
	}
	const base = {
		name: 's._domainkey.example.com',
		type: 'TXT',
		ttl: 1,
	} as const;

	test('a 418-char DKIM value comes back equal', async () => {
		const dns = store();
		const dkim = `v=DKIM1; k=rsa; p=${'MIIBIjANBgkq'.repeat(34).slice(0, 400)}`;
		expect(dkim).toHaveLength(418);
		const created = await dns.createRecord('z', { ...base, content: dkim });
		expect(created.content).toBe(dkim);
		const [listed] = await dns.listRecords('z');
		expect(listed?.content).toBe(dkim);
	});

	test('quotes and backslashes are escaped and restored', async () => {
		const dns = store();
		const value = 'a "quoted" \\ value';
		const created = await dns.createRecord('z', { ...base, content: value });
		expect(created.content).toBe(value);
	});

	test('chunks are 255 UTF-8 bytes, not UTF-16 units', async () => {
		const { fetch, calls } = fake(() => ok(rec({ type: 'TXT' })));
		const value = 'é'.repeat(200);
		await cloudflare({ token: TOKEN, fetch }).createRecord('z', {
			...base,
			content: value,
		});
		const { content } = JSON.parse(String(calls[0]?.init.body)) as {
			content: string;
		};
		const chunks = [...content.matchAll(/"([^"]*)"/g)].map((m) => m[1] ?? '');
		expect(chunks.length).toBe(2);
		for (const c of chunks) {
			expect(new TextEncoder().encode(c).length).toBeLessThanOrEqual(255);
		}
		expect(chunks.join('')).toBe(value);
	});
});

import { DnsProviderError } from './errors';
import type {
	DnsProvider,
	DnsRecord,
	DnsRecordData,
	DnsRecordInput,
	DnsRecordType,
	DnsZone,
	ListRecordsFilter,
} from './types';

const BASE_URL = 'https://api.cloudflare.com/client/v4';
const PER_PAGE = 100;
const MAX_PAGES = 200;
const DEFAULT_TIMEOUT_MS = 10_000;
const TXT_CHUNK = 255;
const PROXIABLE: ReadonlySet<DnsRecordType> = new Set(['A', 'AAAA', 'CNAME']);

export interface CloudflareOptions {
	/** An API token with Zone:Read and DNS:Edit. Never stored on the provider. */
	token: string;
	/** Defaults to the global `fetch`. */
	fetch?: typeof fetch;
	/** Per-request timeout in milliseconds. Defaults to 10 000. */
	timeout?: number;
	/** Aborts every call of this provider. */
	signal?: AbortSignal;
}

interface CfError {
	code?: number;
	message?: string;
}
interface CfEnvelope {
	success?: boolean;
	errors?: CfError[];
	result?: unknown;
	result_info?: { total_pages?: number };
}
interface CfRecord {
	id: string;
	name: string;
	type: DnsRecordType;
	content?: string;
	ttl: number;
	priority?: number;
	proxied?: boolean;
	data?: DnsRecordData;
}

/** A Cloudflare implementation of `DnsProvider` (API v4, fixed base URL). */
export function cloudflare(options: CloudflareOptions): DnsProvider {
	const { token, timeout = DEFAULT_TIMEOUT_MS, signal } = options;
	if (typeof token !== 'string' || token.trim() === '') {
		throw new DnsProviderError('INVALID', 'A Cloudflare token is required');
	}
	const doFetch = options.fetch ?? fetch;

	/** Removes the token (and a Bearer form of it) from text we did not write. */
	const scrub = (text: string): string =>
		text.split(token).join('[redacted]').slice(0, 300);

	async function call(
		method: 'GET' | 'POST' | 'PUT',
		path: string,
		query?: Record<string, string>,
		body?: unknown,
	): Promise<CfEnvelope> {
		const url = new URL(BASE_URL + path);
		for (const [k, v] of Object.entries(query ?? {})) {
			url.searchParams.set(k, v);
		}
		const signals = [AbortSignal.timeout(timeout)];
		if (signal) signals.push(signal);

		let res: Response;
		try {
			res = await doFetch(url.toString(), {
				method,
				headers: {
					Authorization: `Bearer ${token}`,
					'Content-Type': 'application/json',
					Accept: 'application/json',
				},
				body: body === undefined ? null : JSON.stringify(body),
				signal: AbortSignal.any(signals),
			});
		} catch {
			// The original error is dropped on purpose: it can echo the request.
			throw new DnsProviderError(
				'UNAVAILABLE',
				'Cloudflare could not be reached (network error, timeout or abort)',
			);
		}

		let envelope: CfEnvelope | undefined;
		try {
			envelope = (await res.json()) as CfEnvelope;
		} catch {
			envelope = undefined;
		}

		if (res.ok && envelope?.success !== false) {
			if (envelope === undefined) {
				throw new DnsProviderError(
					'UNAVAILABLE',
					'Cloudflare answered with a body that is not JSON',
					{ status: res.status },
				);
			}
			return envelope;
		}
		throw toError(res, envelope);
	}

	function toError(res: Response, envelope?: CfEnvelope): DnsProviderError {
		const errors = Array.isArray(envelope?.errors) ? envelope.errors : [];
		const providerCodes = errors
			.map((e) => e.code)
			.filter((c): c is number => typeof c === 'number');
		const detail = errors
			.map((e) => (typeof e.message === 'string' ? e.message : ''))
			.filter(Boolean)
			.join('; ');
		const init = {
			status: res.status,
			...(providerCodes.length ? { providerCodes } : {}),
		};
		const say = (what: string) =>
			scrub(`Cloudflare ${res.status}: ${what}${detail ? ` (${detail})` : ''}`);
		const { status } = res;
		if (status === 401 || status === 403) {
			return new DnsProviderError(
				'AUTH',
				say('the token is invalid or lacks permission'),
				init,
			);
		}
		if (status === 404) {
			return new DnsProviderError('NOT_FOUND', say('not found'), init);
		}
		if (status === 429) {
			const retryAfter = parseRetryAfter(res.headers.get('retry-after'));
			return new DnsProviderError('RATE_LIMITED', say('rate limited'), {
				...init,
				...(retryAfter !== undefined ? { retryAfter } : {}),
			});
		}
		if (status >= 500) {
			return new DnsProviderError('UNAVAILABLE', say('server error'), init);
		}
		return new DnsProviderError(
			'INVALID',
			say('the request was refused'),
			init,
		);
	}

	const requireId = (what: string, value: string) => {
		if (typeof value !== 'string' || value === '') {
			throw new DnsProviderError('INVALID', `${what} is required`);
		}
		return encodeURIComponent(value);
	};

	return {
		async findZone(name) {
			const labels = name
				.trim()
				.toLowerCase()
				.replace(/\.$/, '')
				.split('.')
				.filter(Boolean);
			if (labels.length < 2) {
				throw new DnsProviderError(
					'INVALID',
					'A domain name with at least two labels is required',
				);
			}
			// Longest suffix first, never a bare TLD.
			for (let i = 0; i <= labels.length - 2; i++) {
				const candidate = labels.slice(i).join('.');
				const env = await call('GET', '/zones', {
					name: candidate,
					status: 'active',
					per_page: '1',
				});
				const zone = (env.result as DnsZone[] | undefined)?.[0];
				if (zone) return { id: zone.id, name: zone.name };
			}
			throw new DnsProviderError(
				'NOT_FOUND',
				`No active Cloudflare zone covers ${scrub(name)}`,
			);
		},

		async listRecords(zoneId, filter?: ListRecordsFilter) {
			const zone = requireId('zoneId', zoneId);
			const records: DnsRecord[] = [];
			for (let page = 1; page <= MAX_PAGES; page++) {
				const query: Record<string, string> = {
					page: String(page),
					per_page: String(PER_PAGE),
				};
				if (filter?.name) query['name'] = filter.name;
				if (filter?.type) query['type'] = filter.type;
				const env = await call('GET', `/zones/${zone}/dns_records`, query);
				for (const r of (env.result as CfRecord[] | undefined) ?? []) {
					records.push(fromCf(r));
				}
				const total = env.result_info?.total_pages ?? 1;
				if (page >= total) break;
			}
			return records;
		},

		async createRecord(zoneId, input) {
			const zone = requireId('zoneId', zoneId);
			const env = await call(
				'POST',
				`/zones/${zone}/dns_records`,
				undefined,
				toCf(input),
			);
			return fromCf(requireResult(env.result));
		},

		async updateRecord(zoneId, id, input) {
			const zone = requireId('zoneId', zoneId);
			const rec = requireId('id', id);
			const env = await call(
				'PUT',
				`/zones/${zone}/dns_records/${rec}`,
				undefined,
				toCf(input),
			);
			return fromCf(requireResult(env.result));
		},
	};
}

function requireResult(result: unknown): CfRecord {
	if (typeof result !== 'object' || result === null || Array.isArray(result)) {
		throw new DnsProviderError(
			'UNAVAILABLE',
			'Cloudflare answered with an unexpected body',
		);
	}
	return result as CfRecord;
}

function parseRetryAfter(value: string | null): number | undefined {
	if (!value) return undefined;
	const seconds = Number(value);
	if (Number.isFinite(seconds) && seconds >= 0) return seconds;
	const date = Date.parse(value);
	if (Number.isNaN(date)) return undefined;
	return Math.max(0, Math.ceil((date - Date.now()) / 1000));
}

/** Cloudflare wants a long TXT as quoted chunks of at most 255 characters. */
function txtContent(content: string): string {
	if (content.startsWith('"') || content.length <= TXT_CHUNK) return content;
	const chunks: string[] = [];
	for (let i = 0; i < content.length; i += TXT_CHUNK) {
		chunks.push(`"${content.slice(i, i + TXT_CHUNK).replaceAll('"', '\\"')}"`);
	}
	return chunks.join(' ');
}

function toCf(input: DnsRecordInput) {
	const body: {
		name: string;
		type: DnsRecordType;
		ttl: number;
		data?: DnsRecordData;
		content?: string;
		priority?: number;
		proxied?: boolean;
	} = {
		name: input.name,
		type: input.type,
		ttl: input.ttl,
	};
	if (input.data) body.data = input.data;
	else
		body.content =
			input.type === 'TXT' ? txtContent(input.content) : input.content;
	if (input.priority !== undefined) body.priority = input.priority;
	if (PROXIABLE.has(input.type)) body.proxied = input.proxied ?? false;
	return body;
}

function fromCf(r: CfRecord): DnsRecord {
	const record: DnsRecord = {
		id: r.id,
		name: r.name,
		type: r.type,
		content: r.content ?? '',
		ttl: r.ttl,
	};
	if (r.priority !== undefined) record.priority = r.priority;
	if (r.proxied !== undefined) record.proxied = r.proxied;
	if (r.data) record.data = r.data;
	return record;
}

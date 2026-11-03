import { DnsProviderError } from '../errors';
import type {
	DnsProvider,
	DnsRecord,
	DnsZone,
	ListRecordsFilter,
} from '../types';
import { scrub } from './errors';
import { fromCf, requireArray, requireResult, toCf } from './records';
import { type Context, call } from './transport';

const PER_PAGE = 100;
const MAX_PAGES = 200;

const requireId = (what: string, value: string) => {
	if (typeof value !== 'string' || value === '') {
		throw new DnsProviderError('INVALID', `${what} is required`);
	}
	return encodeURIComponent(value);
};

export async function findZone(ctx: Context, name: string): Promise<DnsZone> {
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
		const env = await call(ctx, 'GET', '/zones', {
			name: candidate,
			status: 'active',
			// Cloudflare's List Zones minimum is 5; only the first row is read.
			per_page: '5',
		});
		const zone = requireArray(env.result)[0];
		if (zone) return { id: zone.id, name: zone.name };
	}
	throw new DnsProviderError(
		'NOT_FOUND',
		`No active Cloudflare zone covers ${scrub(ctx, name)}`,
	);
}

export async function listRecords(
	ctx: Context,
	zoneId: string,
	filter?: ListRecordsFilter,
): Promise<DnsRecord[]> {
	const zone = requireId('zoneId', zoneId);
	const records: DnsRecord[] = [];
	let totalPages: number | undefined;
	for (let page = 1; page <= MAX_PAGES; page++) {
		const query: Record<string, string> = {
			page: String(page),
			per_page: String(PER_PAGE),
		};
		if (filter?.name) query['name'] = filter.name;
		if (filter?.type) query['type'] = filter.type;
		const env = await call(ctx, 'GET', `/zones/${zone}/dns_records`, query);
		const rows = requireArray(env.result);
		for (const r of rows) records.push(fromCf(r));
		totalPages = env.result_info?.total_pages;
		// Without result_info, a full page means there may be more.
		const done =
			typeof totalPages === 'number'
				? page >= totalPages
				: rows.length < PER_PAGE;
		if (done) return records;
	}
	throw new DnsProviderError(
		'UNAVAILABLE',
		`Cloudflare lists more than ${MAX_PAGES} pages of records (${totalPages ?? 'an unknown number of'} pages, ${records.length} rows read); narrow the listing with a name or type filter`,
	);
}

export function createProvider(ctx: Context): DnsProvider {
	return {
		findZone: (name) => findZone(ctx, name),
		listRecords: (zoneId, filter) => listRecords(ctx, zoneId, filter),

		async createRecord(zoneId, input) {
			const zone = requireId('zoneId', zoneId);
			const env = await call(
				ctx,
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
				ctx,
				'PUT',
				`/zones/${zone}/dns_records/${rec}`,
				undefined,
				toCf(input),
			);
			return fromCf(requireResult(env.result));
		},
	};
}

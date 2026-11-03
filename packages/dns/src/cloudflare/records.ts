import { DnsProviderError } from '../errors';
import type {
	DnsRecord,
	DnsRecordData,
	DnsRecordInput,
	DnsRecordType,
} from '../types';

export const PROXIABLE: ReadonlySet<DnsRecordType> = new Set([
	'A',
	'AAAA',
	'CNAME',
]);
const TXT_CHUNK = 255;

export interface CfRecord {
	id: string;
	name: string;
	type: DnsRecordType;
	content?: string;
	ttl: number;
	priority?: number;
	proxied?: boolean;
	data?: DnsRecordData;
}

export function requireArray(result: unknown): Record<string, unknown>[] {
	if (
		!Array.isArray(result) ||
		!result.every(
			(r) =>
				typeof r === 'object' &&
				r !== null &&
				!Array.isArray(r) &&
				typeof (r as { id?: unknown }).id === 'string',
		)
	) {
		throw new DnsProviderError(
			'UNAVAILABLE',
			'Cloudflare answered with an unexpected body',
		);
	}
	return result as Record<string, unknown>[];
}

export function requireResult(result: unknown): CfRecord {
	if (typeof result !== 'object' || result === null || Array.isArray(result)) {
		throw new DnsProviderError(
			'UNAVAILABLE',
			'Cloudflare answered with an unexpected body',
		);
	}
	return result as CfRecord;
}

const encoder = new TextEncoder();

/**
 * Cloudflare wants a TXT with quotes, backslashes or over 255 bytes as quoted
 * chunks of at most 255 bytes (UTF-8), with `\` and `"` escaped.
 */
function txtContent(content: string): string {
	if (content.startsWith('"')) return content;
	if (encoder.encode(content).length <= TXT_CHUNK && !/["\\]/.test(content)) {
		return content;
	}
	const chunks: string[] = [];
	let chunk = '';
	let size = 0;
	for (const ch of content) {
		const n = encoder.encode(ch).length;
		if (size + n > TXT_CHUNK) {
			chunks.push(chunk);
			chunk = '';
			size = 0;
		}
		chunk += ch;
		size += n;
	}
	chunks.push(chunk);
	return chunks
		.map((c) => `"${c.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`)
		.join(' ');
}

const QUOTED_CHUNKS = /^"(?:[^"\\]|\\.)*"(?:\s+"(?:[^"\\]|\\.)*")*$/;

/** The plain value of a TXT that Cloudflare returns as quoted chunks. */
function txtPlain(content: string): string {
	const trimmed = content.trim();
	if (!QUOTED_CHUNKS.test(trimmed)) return content;
	return [...trimmed.matchAll(/"((?:[^"\\]|\\.)*)"/g)]
		.map((m) => (m[1] ?? '').replace(/\\(.)/g, '$1'))
		.join('');
}

export function toCf(input: DnsRecordInput) {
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

export function fromCf(r: CfRecord): DnsRecord {
	const record: DnsRecord = {
		id: r.id,
		name: r.name,
		type: r.type,
		content: r.type === 'TXT' ? txtPlain(r.content ?? '') : (r.content ?? ''),
		ttl: r.ttl,
	};
	if (r.priority !== undefined) record.priority = r.priority;
	if (r.proxied !== undefined) record.proxied = r.proxied;
	if (r.data) record.data = r.data;
	return record;
}

export type DnsRecordType =
	| 'A'
	| 'AAAA'
	| 'MX'
	| 'TXT'
	| 'CNAME'
	| 'SRV'
	| 'CAA';

/** The structured fields of an SRV or a CAA record. */
export type DnsRecordData = Record<string, string | number | boolean>;

export interface DnsZone {
	id: string;
	/** The zone's apex, e.g. `example.com`. */
	name: string;
}

/** What a caller writes. */
export interface DnsRecordInput {
	/** The full name, e.g. `mail.example.com`, or `example.com` for the apex. */
	name: string;
	type: DnsRecordType;
	/** The value. For SRV and CAA, put the fields in `data` instead. */
	content: string;
	/** Seconds; `1` means automatic at Cloudflare. */
	ttl: number;
	/** MX (and SRV through `data`) priority. */
	priority?: number;
	/** Only A, AAAA and CNAME can be proxied. Written as `false` unless set. */
	proxied?: boolean;
	/** SRV and CAA fields. */
	data?: DnsRecordData;
}

/** What the provider returns: an input plus its id. */
export interface DnsRecord extends DnsRecordInput {
	id: string;
}

export interface ListRecordsFilter {
	/** The full name to match exactly. */
	name?: string;
	type?: DnsRecordType;
}

/**
 * Create or fix records at a DNS host. There is no delete, by design: a caller
 * can add what is missing and correct what is wrong, never remove.
 */
export interface DnsProvider {
	/** The zone whose name is the longest active suffix of `name`. */
	findZone(name: string): Promise<DnsZone>;
	/** Every matching record, all pages. */
	listRecords(zoneId: string, filter?: ListRecordsFilter): Promise<DnsRecord[]>;
	createRecord(zoneId: string, input: DnsRecordInput): Promise<DnsRecord>;
	/** Replaces the record `id` with `input`. */
	updateRecord(
		zoneId: string,
		id: string,
		input: DnsRecordInput,
	): Promise<DnsRecord>;
}

const ALLOWED_TOP = new Set(['global', 'rest', 'graphql']);
const ALLOWED_GLOBAL = new Set(['basePath', 'unmatched']);
const ALLOWED_TERMS = new Set([
	'public',
	'authenticated',
	'permissions',
	'relations',
]);

/** Thrown when a document uses something the restricted profile refuses. */
export class RestrictedRulesError extends Error {
	override readonly name = 'RestrictedRulesError';
	constructor(readonly violations: readonly string[]) {
		super(violations.join('\n'));
	}
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

const NOT_ALLOWED = 'is not allowed in the restricted profile';

function checkEntry(label: string, entry: unknown, out: string[]): void {
	if (!isRecord(entry)) return;
	for (const key of Object.keys(entry)) {
		if (ALLOWED_TERMS.has(key)) continue;
		const hint =
			key === 'keto'
				? ' (use `relations`)'
				: key === 'authorities'
					? ' (use `permissions`)'
					: '';
		out.push(`Rule ${label}: \`${key}\` ${NOT_ALLOWED}${hint}`);
	}
}

function checkGlobal(global: unknown, out: string[]): void {
	if (!isRecord(global)) return;
	for (const key of Object.keys(global)) {
		if (!ALLOWED_GLOBAL.has(key)) out.push(`global.${key} ${NOT_ALLOWED}`);
	}
	if (global['unmatched'] !== undefined && global['unmatched'] !== 'deny') {
		out.push(
			'global.unmatched: only `deny` is allowed in the restricted profile (it is forced to `deny` when absent)',
		);
	}
}

/**
 * Collects every refusal of the restricted profile in a raw document, each
 * naming the section and the path. Throws `RestrictedRulesError` when any.
 */
export function assertRestrictedRules(raw: unknown): void {
	if (!isRecord(raw)) return; // the schema reports a non-object
	const out: string[] = [];
	for (const key of Object.keys(raw)) {
		if (!ALLOWED_TOP.has(key)) out.push(`Section \`${key}\` ${NOT_ALLOWED}`);
	}
	checkGlobal(raw['global'], out);
	if (isRecord(raw['rest'])) {
		for (const [path, methods] of Object.entries(raw['rest'])) {
			if (!isRecord(methods)) continue;
			for (const [method, entry] of Object.entries(methods)) {
				checkEntry(`${method} ${path}`, entry, out);
			}
		}
	}
	if (isRecord(raw['graphql'])) {
		for (const [type, fields] of Object.entries(raw['graphql'])) {
			if (!isRecord(fields)) continue;
			for (const [field, entry] of Object.entries(fields)) {
				checkEntry(`${type}.${field}`, entry, out);
			}
		}
	}
	if (out.length > 0) throw new RestrictedRulesError(out);
}

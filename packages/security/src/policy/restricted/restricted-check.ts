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
const RESERVED = new Set(['__proto__', 'constructor', 'prototype']);
const RELATION_KEYS = new Set(['require', 'onDeny', 'message']);
const TERM_KEYS = new Set(['namespace', 'relation', 'id']);

function checkReserved(
	where: string,
	obj: Record<string, unknown>,
	out: string[],
): void {
	for (const key of Object.getOwnPropertyNames(obj)) {
		if (RESERVED.has(key)) {
			out.push(`${where}: \`${key}\` is a reserved name and ${NOT_ALLOWED}`);
		}
	}
}

function checkRelations(
	label: string,
	relations: unknown,
	out: string[],
): void {
	if (!Array.isArray(relations)) return;
	relations.forEach((check, i) => {
		if (!isRecord(check)) return;
		for (const key of Object.keys(check)) {
			if (!RELATION_KEYS.has(key)) {
				out.push(`Rule ${label}: \`relations[${i}].${key}\` ${NOT_ALLOWED}`);
			}
		}
		if (!Array.isArray(check['require'])) return;
		for (const alt of check['require']) {
			if (!Array.isArray(alt)) continue;
			for (const term of alt) {
				if (!isRecord(term)) continue;
				for (const key of Object.keys(term)) {
					if (!TERM_KEYS.has(key)) {
						out.push(
							`Rule ${label}: \`relations[${i}].require.${key}\` ${NOT_ALLOWED}`,
						);
					}
				}
			}
		}
	});
}

function checkEntry(label: string, entry: unknown, out: string[]): void {
	if (!isRecord(entry)) return;
	checkReserved(`Rule ${label}`, entry, out);
	checkRelations(label, entry['relations'], out);
	for (const key of Object.getOwnPropertyNames(entry)) {
		if (RESERVED.has(key)) continue;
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
	checkReserved('global', global, out);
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
	checkReserved('Document', raw, out);
	for (const key of Object.keys(raw)) {
		if (!ALLOWED_TOP.has(key)) out.push(`Section \`${key}\` ${NOT_ALLOWED}`);
	}
	checkGlobal(raw['global'], out);
	if (isRecord(raw['rest'])) {
		checkReserved('rest', raw['rest'], out);
		for (const [path, methods] of Object.entries(raw['rest'])) {
			if (!isRecord(methods)) continue;
			checkReserved(`rest ${path}`, methods, out);
			for (const [method, entry] of Object.entries(methods)) {
				checkEntry(`${method} ${path}`, entry, out);
			}
		}
	}
	if (isRecord(raw['graphql'])) {
		checkReserved('graphql', raw['graphql'], out);
		for (const [type, fields] of Object.entries(raw['graphql'])) {
			if (!isRecord(fields)) continue;
			checkReserved(`graphql ${type}`, fields, out);
			for (const [field, entry] of Object.entries(fields)) {
				checkEntry(`${type}.${field}`, entry, out);
			}
		}
	}
	if (out.length > 0) throw new RestrictedRulesError(out);
}

/**
 * Maps a schema failure of the restricted profile into the one error type
 * callers handle: a `RestrictedRulesError` with `path: message` lines.
 */
export function restrictedSchemaError(error: {
	issues: readonly { path: readonly PropertyKey[]; message: string }[];
}): RestrictedRulesError {
	return new RestrictedRulesError(
		error.issues.map((i) => {
			const path = i.path.map(String).join('.');
			return `${path || '(document)'}: ${i.message}`;
		}),
	);
}

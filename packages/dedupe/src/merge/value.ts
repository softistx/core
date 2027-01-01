/**
 * A text form of a value, the same for two equal values: object keys in any
 * order, `Date`s by their instant, objects with `toJSON` by what it answers.
 */
export const canonical = (value: unknown): string => {
	if (value === undefined) return 'u';
	if (typeof value === 'string') return JSON.stringify(value);
	if (typeof value === 'bigint') return `${value}n`;
	if (value === null || typeof value !== 'object') return String(value);
	if (value instanceof Date) return `D${value.getTime()}`;
	if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
	if (value instanceof Map)
		return `M${canonical([...value].map(canonical).sort())}`;
	if (value instanceof Set)
		return `S${canonical([...value].map(canonical).sort())}`;
	if (value instanceof Uint8Array) return `B${value.join('.')}`;
	const json = (value as { toJSON?: unknown }).toJSON;
	if (typeof json === 'function') return `J${canonical(json.call(value))}`;
	return `{${Object.entries(value)
		.filter(([, entry]) => entry !== undefined)
		.sort(([a], [b]) => (a < b ? -1 : 1))
		.map(([key, entry]) => `${JSON.stringify(key)}:${canonical(entry)}`)
		.join(',')}}`;
};

/** Nothing to keep: absent, `null`, a blank text or an empty list. */
export const isEmpty = (value: unknown): boolean =>
	value === undefined ||
	value === null ||
	(typeof value === 'string' && value.trim() === '') ||
	(Array.isArray(value) && value.length === 0);

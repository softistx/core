import { createHash } from 'node:crypto';
import { type Field, readValues } from '../record/read';

/**
 * A SHA-256 of the normalised declared fields of both records, the same in
 * either order. It changes when one of these values does, and when a field is
 * added to or removed from the description.
 */
export const fingerprintPair = <R extends object>(
	fields: readonly Field<R>[],
	a: R,
	b: R,
): string => {
	const sorted = [...fields].sort((x, y) => (x.name < y.name ? -1 : 1));
	const sides = [a, b]
		.map((record) => JSON.stringify([...readValues(sorted, record)]))
		.sort();
	return createHash('sha256').update(JSON.stringify(sides)).digest('hex');
};

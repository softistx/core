import { DedupeError } from '../errors';
import type { Merger } from '../merge/types';
import type { MergePorts, ReferenceSource, StoredRecord } from './ports';

export interface Context<R extends object> {
	merger: Merger<R>;
	ports: MergePorts<R>;
	leaseMs: number;
	newId: () => string;
}

export const loadRecord = async <R extends object>(
	context: Context<R>,
	id: string,
): Promise<StoredRecord<R>> => {
	const stored = await context.ports.store.load(id);
	if (!stored)
		throw new DedupeError(
			'RECORD_NOT_FOUND',
			'a record of the merge is not in the store: restore it, never delete a merged record',
		);
	return stored;
};

export const sourceOf = <R extends object>(
	context: Context<R>,
	kind: string,
): ReferenceSource => {
	const source = context.ports.references.find((entry) => entry.kind === kind);
	if (!source)
		throw new DedupeError(
			'UNKNOWN_REFERENCE_KIND',
			`references: add the source of kind "${kind}", which the journal names`,
		);
	return source;
};

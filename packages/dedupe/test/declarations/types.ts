// The public types as a consumer sees them: exported values whose types are
// inferred must be nameable through `@softistx/dedupe` alone, and a field name
// that the record does not have must not compile.

import {
	createMergeExecutor,
	DedupeError,
	type DedupeErrorCode,
	defineMerge,
	defineRecordType,
	type LaterChange,
	type Match,
	type MergeExecutor,
	type MergePlan,
	type MergeReport,
	type Merger,
	type RecordStore,
	type RecordType,
} from '@softistx/dedupe';
import { type Memory, memoryPorts } from '@softistx/dedupe/testing';

interface Product {
	label: string;
	barcode?: string | null;
}

export const products = defineRecordType<Product>({
	fields: {
		label: { compare: 'text', weight: 2 },
		barcode: { compare: 'identifier', weight: 3, rulesOut: true },
	},
	blocking: [['barcode'], [{ field: 'label', prefix: 4 }]],
});

export const typed: RecordType<Product> = products;

export const match: Match = products.score(
	{ label: 'a' },
	{ label: 'b', barcode: null },
);

export const keys: string[] = products.blockingKeys({ label: 'a' });

export const code: DedupeErrorCode = new DedupeError('INVALID_VALUE', 'message')
	.code;

interface Item {
	id: string;
	label?: string;
}

export const merger: Merger<Item> = defineMerge<Item>({
	id: (item) => item.id,
	fields: ['label'],
});

export const memory: Memory<Item> = memoryPorts<Item>({
	records: { a: { id: 'a' }, b: { id: 'b' } },
});

export const plan: MergePlan = merger.planMerge({ id: 'a' }, { id: 'b' });

export const executor: MergeExecutor = createMergeExecutor(
	merger,
	memory.ports,
);

export const store: RecordStore<Item> = {
	load: async (id) => ({ record: { id }, version: 1 }),
	write: async (_id, _patch, version) => version === 1,
	close: async () => {},
	reopen: async () => {},
};

export const changed = async (): Promise<LaterChange[]> => {
	const report: MergeReport = await executor.execute(plan);
	return report.later;
};

export const wrongMergeField = defineMerge<Item>({
	id: (item) => item.id,
	// @ts-expect-error -- an Item has no `colour`
	fields: ['colour'],
});

export const wrongField = defineRecordType<Product>({
	fields: {
		// @ts-expect-error -- a Product has no `colour`
		colour: { compare: 'text', weight: 1 },
	},
	blocking: [['label']],
});

// A field with a `get` takes any name, beside fields named after a key.
export const virtualField = defineRecordType<Product>({
	fields: {
		barcode: { compare: 'identifier', weight: 3 },
		initial: {
			compare: 'exact',
			weight: 1,
			get: (product) => product.label.slice(0, 1),
		},
	},
	blocking: [['barcode'], [{ field: 'initial', prefix: 1 }]],
	dismissal: ['initial'],
});

export const untypedGet = defineRecordType<Product>({
	fields: {
		initial: {
			compare: 'exact',
			weight: 1,
			// @ts-expect-error -- `get` is handed a Product, which has no `colour`
			get: (product) => product.colour,
		},
	},
	blocking: [['initial']],
});

export const wrongFieldBesideVirtual = defineRecordType<Product>({
	fields: {
		initial: { compare: 'exact', weight: 1, get: (product) => product.label },
		// @ts-expect-error -- without `get`, a Product has no `colour`
		colour: { compare: 'text', weight: 1 },
	},
	blocking: [['initial']],
});

// @ts-expect-error -- a Product needs a label
products.blockingKeys({ barcode: '1' });

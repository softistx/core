// The public types as a consumer sees them: exported values whose types are
// inferred must be nameable through `@softistx/dedupe` alone, and a field name
// that the record does not have must not compile.

import {
	DedupeError,
	defineRecordType,
	type Match,
	type RecordType,
} from '@softistx/dedupe';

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

export const code: 'INVALID_RECORD_TYPE' | 'INVALID_VALUE' = new DedupeError(
	'INVALID_VALUE',
	'message',
).code;

export const wrongField = defineRecordType<Product>({
	fields: {
		// @ts-expect-error -- a Product has no `colour`
		colour: { compare: 'text', weight: 1 },
	},
	blocking: [['label']],
});

// @ts-expect-error -- a Product needs a label
products.blockingKeys({ barcode: '1' });

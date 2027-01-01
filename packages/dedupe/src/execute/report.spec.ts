import { describe, expect, test } from 'bun:test';
import type { MergeEntry } from './entry';
import { countsOf, undoReport } from './report';

describe('report', () => {
	test('counts per kind', () => {
		expect(countsOf({ orders: ['1', '2'], notes: [] })).toEqual({
			orders: 2,
			notes: 0,
		});
	});

	test('a field edited since is not restored', () => {
		const entry = {
			after: { a: { present: false }, b: { present: false } },
			moved: {},
		} as unknown as MergeEntry;
		const report = undoReport(
			entry,
			[{ type: 'field', record: 'kept', field: 'a' }],
			true,
		);
		expect(report.fields).toEqual(['b']);
	});
});

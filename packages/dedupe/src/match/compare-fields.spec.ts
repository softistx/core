import { describe, expect, test } from 'bun:test';
import { fieldsOf } from '../record/read';
import { compareFields } from './compare-fields';

const fields = fieldsOf<{ name: string; code: string }>({
	fields: {
		name: { compare: 'text', weight: 1 },
		code: { compare: 'identifier', weight: 1 },
	},
	blocking: [['name']],
});

describe('compareFields', () => {
	test('answers no outcome for a value one side lacks', () => {
		const [name, code] = compareFields(
			fields,
			new Map([
				['name', 'chair'],
				['code', ''],
			]),
			new Map([
				['name', 'chair'],
				['code', 'A1'],
			]),
		);
		expect(name).toMatchObject({ equal: true });
		expect(code).toMatchObject({ outcome: null, equal: false });
	});
});

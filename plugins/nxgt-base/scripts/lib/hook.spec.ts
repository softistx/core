import { describe, expect, test } from 'bun:test';
import { disabled, type HookPart } from './hook';

const VARIABLES: Record<HookPart, string> = {
	economy: 'NXGT_ECONOMY_DISABLE',
	crew: 'NXGT_CREW_DISABLE',
	autonomy: 'NXGT_AUTONOMY_DISABLE',
	issues: 'NXGT_ISSUES_DISABLE',
};

describe.each(Object.entries(VARIABLES) as [HookPart, string][])(
	'disabled(%s)',
	(part, variable) => {
		test.each(['1', 'true', 'TRUE', ' 1 '])('%p opts out', (value) => {
			expect(disabled(part, { [variable]: value })).toBe(true);
		});

		test.each([undefined, '', '0', 'false', 'no', 'yes'])(
			'%p keeps the part on',
			(value) => {
				expect(disabled(part, { [variable]: value })).toBe(false);
			},
		);

		test('another part opt-out does not turn it off', () => {
			const others = Object.values(VARIABLES).filter((v) => v !== variable);
			const env = Object.fromEntries(others.map((v) => [v, '1']));
			expect(disabled(part, env)).toBe(false);
		});
	},
);

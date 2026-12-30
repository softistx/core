import { describe, expect, it } from 'bun:test';
import { consumerConfig, diagnosticsOf, probeSource } from './consumer';
import { NODENEXT } from './emit';

describe('diagnosticsOf', () => {
	it('keeps our packages, the probe and file-less errors apart from a dependency', () => {
		const output = [
			'../node_modules/@softistx/i18n/dist/index.d.ts(1,15): error TS2834: Relative import paths need explicit file extensions.',
			"index.ts(1,1): error TS2307: Cannot find module 'x'.",
			"error TS2688: Cannot find type definition file for 'bun'.",
			'../node_modules/@types/nodemailer/index.d.ts(3,18): error TS2430: Interface incorrectly extends.',
			'  a continuation line',
		].join('\n');
		const { ours, others } = diagnosticsOf(output);
		expect(ours).toHaveLength(3);
		expect(others).toHaveLength(1);
	});

	it('lets through only the known upstream error, in its own file', () => {
		const known = `../node_modules/@softistx/shared-graphql/dist/security/policies/policy.types.d.ts(1,15): error TS2305: Module '"stx-sdk/auth"' has no exported member 'components'.`;
		expect(diagnosticsOf(known).ours).toHaveLength(0);
		expect(
			diagnosticsOf(known.replace('policy.types', 'other')).ours,
		).toHaveLength(1);
	});

	it('counts a dependency nested under one of ours as a dependency', () => {
		const { others } = diagnosticsOf(
			'node_modules/@softistx/shared/node_modules/x/a.d.ts(1,1): error TS1005: x',
		);
		expect(others).toHaveLength(1);
	});
});

describe('probeSource', () => {
	it('imports every subpath and uses each binding', () => {
		expect(probeSource(['a', 'a/b'])).toBe(
			'import * as m0 from "a";\nimport * as m1 from "a/b";\nexport const all = [m0, m1];\n',
		);
	});
});

describe('consumerConfig', () => {
	it('checks the declarations instead of emitting them', () => {
		expect(consumerConfig(NODENEXT)).toMatchObject({
			compilerOptions: {
				moduleResolution: 'NodeNext',
				skipLibCheck: false,
				noEmit: true,
			},
		});
		expect(consumerConfig(NODENEXT)).not.toHaveProperty(
			'compilerOptions.declaration',
		);
	});
});

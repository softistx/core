import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import {
	type Emitted,
	installedTsc,
	NODENEXT,
	TSCONFIG,
	type Tsc,
} from './emit';
import type { Pkg } from './packages';

/** A diagnostic's first line: `file(line,col): error TSxxxx: message`. */
const DIAGNOSTIC = /^(?:(.+?)\(\d+,\d+\): )?error TS\d+: /;

/**
 * Errors reported in our files that are a dependency's fault and that nothing
 * here can fix. Each names one file, one code and one module, and goes away
 * with its issue.
 */
const UPSTREAM = [
	// Temporary, until softistx/stx-sdk#71: stx-sdk's declarations have
	// extensionless imports, so under nodenext `stx-sdk/auth` exports nothing.
	/@softistx\/shared-graphql\/dist\/security\/policies\/policy\.types\.d\.ts\(.*TS2305: Module '"stx-sdk\/auth"'/,
];

/**
 * The diagnostics that are this repository's: in an installed `@softistx`
 * package, in the probe itself, or in no file at all (a broken option). The
 * rest are a dependency's own, which `skipLibCheck: false` reads too. An
 * augmentation that clashes is reported on both declarations, so our half is
 * always among ours.
 */
export function diagnosticsOf(output: string): {
	ours: string[];
	others: string[];
} {
	const ours: string[] = [];
	const others: string[] = [];
	for (const line of output.split('\n')) {
		const found = DIAGNOSTIC.exec(line);
		if (!found) continue;
		const file = found[1];
		const mine =
			!UPSTREAM.some((known) => known.test(line)) &&
			(file === undefined ||
				!file.includes('node_modules/') ||
				/node_modules\/@softistx\/(?![^/]+\/node_modules\/)/.test(file));
		(mine ? ours : others).push(line);
	}
	return { ours, others };
}

/** One import of every subpath, each kept so that nothing is elided. */
export function probeSource(subpaths: readonly string[]): string {
	const imports = subpaths.map(
		(s, i) => `import * as m${i} from ${JSON.stringify(s)};`,
	);
	const names = subpaths.map((_, i) => `m${i}`).join(', ');
	return `${imports.join('\n')}\nexport const all = [${names}];\n`;
}

/**
 * Type-checks a consumer of every declared subpath against the installed
 * tarballs with `skipLibCheck: false`, under `nodenext` then `bundler`; false
 * if one of our declarations has an error.
 */
export async function consumerTypechecks(
	workdir: string,
	packages: readonly Pick<Pkg, 'subpaths'>[],
	tsc: Tsc = installedTsc(workdir),
): Promise<boolean> {
	const subpaths = packages.flatMap((p) => p.subpaths);
	console.log(
		`\nType-checking a consumer of ${subpaths.length} subpaths, skipLibCheck off…\n`,
	);
	const dir = join(workdir, 'consumer');
	await mkdir(dir, { recursive: true });
	await Bun.write(join(dir, 'package.json'), '{ "type": "module" }');
	await Bun.write(join(dir, 'index.ts'), probeSource(subpaths));
	let broken = false;
	for (const [resolution, base] of [
		['nodenext', NODENEXT],
		['bundler', TSCONFIG],
	] as const) {
		await Bun.write(
			join(dir, 'tsconfig.json'),
			JSON.stringify(consumerConfig(base)),
		);
		const answer: Emitted = await tsc(dir);
		const { ours, others } = diagnosticsOf(answer.output);
		// A tsc that failed and printed no diagnostic never counts as a pass.
		const silent = answer.exitCode !== 0 && ours.length + others.length === 0;
		const ok = ours.length === 0 && !silent;
		if (!ok) broken = true;
		console.log(
			`  ${ok ? 'ok  ' : 'FAIL'}    ${resolution.padEnd(10)}` +
				`${ours.length} error(s) of ours, ${others.length} of dependencies`,
		);
		for (const line of silent ? [answer.output.trim()] : ours.slice(0, 20)) {
			console.log(`            ${line}`);
		}
	}
	if (broken) {
		console.error(
			'\nOur declarations do not type-check in a consumer. A TS2834 or TS2305\n' +
				'under nodenext is a relative import with no extension. See AGENTS.md.',
		);
	}
	return !broken;
}

/** The fixtures' settings, checking declarations instead of emitting them. */
export function consumerConfig(base: typeof TSCONFIG): object {
	const { declaration, emitDeclarationOnly, outDir, ...options } =
		base.compilerOptions;
	return {
		compilerOptions: { ...options, noEmit: true, skipLibCheck: false },
		include: ['index.ts'],
	};
}

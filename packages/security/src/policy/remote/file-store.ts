import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { PolicyStore, StoredPolicy } from './types';

/**
 * Keeps the last accepted policy in one JSON file. A write goes to a temp
 * file beside it, then renames over it, so a crash never leaves half a file.
 * A missing file is `null`; an unreadable one throws.
 */
export function filePolicyStore(path: string): PolicyStore {
	return {
		async read() {
			let text: string;
			try {
				text = await readFile(path, 'utf8');
			} catch (error) {
				if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
				throw error;
			}
			const value = JSON.parse(text) as Partial<StoredPolicy>;
			if (typeof value.jws !== 'string' || !value.jwks) {
				throw new Error(`${path} is not a stored policy`);
			}
			return value as StoredPolicy;
		},
		async write(value) {
			const temp = `${path}.${process.pid}.${Date.now()}.tmp`;
			await mkdir(dirname(path), { recursive: true });
			try {
				await writeFile(temp, JSON.stringify(value), { mode: 0o600 });
				await rename(temp, path);
			} catch (error) {
				await rm(temp, { force: true }).catch(() => {});
				throw error;
			}
		},
	};
}

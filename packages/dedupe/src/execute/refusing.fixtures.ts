import type { Memory } from '../testing/memory';
import type { MergePorts } from './ports';

/**
 * Ports where something happens during the first `times` writes of a record.
 * With `before`, it runs between the read and the write, and the store's own
 * version check decides. Without it, the store says no.
 */
export const refusing = <R extends object>(
	memory: Memory<R>,
	times: number,
	before?: () => void,
): MergePorts<R> => {
	const { store } = memory.ports;
	let left = times;
	return {
		...memory.ports,
		store: {
			...store,
			write: async (id, patch, version) => {
				if (left === 0) return store.write(id, patch, version);
				left -= 1;
				before?.();
				// `version` predates whatever `before` edited.
				return store.write(id, patch, before ? version : Symbol('stale'));
			},
		},
	};
};

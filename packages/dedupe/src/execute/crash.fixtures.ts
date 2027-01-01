import type { Memory } from '../testing/memory';
import type { MergePorts } from './ports';

export class Crash extends Error {}

/**
 * The ports of a process that dies before its write number `at` (from 0):
 * that write and every call after it fail, the release of the lease included.
 */
export const crashingAt = <R extends object>(
	memory: Memory<R>,
	at: number,
): MergePorts<R> => {
	let writes = 0;
	let dead = false;
	const wrap =
		<A extends unknown[], T>(
			call: (...args: A) => Promise<T>,
			writing: boolean,
		) =>
		async (...args: A): Promise<T> => {
			if (writing && writes++ === at) dead = true;
			if (dead) throw new Crash('the process died');
			return call(...args);
		};
	const { store, journal, lease, clock, references } = memory.ports;
	return {
		clock,
		store: {
			load: wrap(store.load, false),
			write: wrap(store.write, true),
			close: wrap(store.close, true),
			reopen: wrap(store.reopen, true),
		},
		journal: {
			create: wrap(journal.create, true),
			save: wrap(journal.save, true),
			get: wrap(journal.get, false),
			list: wrap(journal.list, false),
		},
		lease: {
			take: wrap(lease.take, true),
			renew: wrap(lease.renew, true),
			release: wrap(lease.release, true),
		},
		references: references.map((source) => ({
			kind: source.kind,
			list: wrap(source.list, false),
			move: wrap(source.move, true),
		})),
	};
};

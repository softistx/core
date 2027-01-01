import { DedupeError } from '../errors';
import type { Context } from './context';

/** Renews the lease, or stops: to call before every write. */
export type Guard = () => Promise<void>;

export const withLease = async <R extends object, T>(
	context: Context<R>,
	ids: readonly string[],
	work: (guard: Guard) => Promise<T>,
): Promise<T> => {
	const { lease, clock } = context.ports;
	const keys = [...ids].sort();
	const holder = context.newId();
	const now = clock.now();
	const until = () => new Date(clock.now().getTime() + context.leaseMs);
	if (!(await lease.take(keys, holder, now, until())))
		throw new DedupeError(
			'LEASE_HELD',
			'another merge or undo holds one of these records: try again when it ends, or when its lease expires',
		);
	try {
		return await work(async () => {
			if (!(await lease.renew(keys, holder, until())))
				throw new DedupeError(
					'LEASE_LOST',
					'the lease expired and was taken over: resume the merge, and raise leaseMs if one write takes that long',
				);
		});
	} finally {
		// A lease that cannot be released expires by itself.
		await lease.release(keys, holder).catch(() => undefined);
	}
};

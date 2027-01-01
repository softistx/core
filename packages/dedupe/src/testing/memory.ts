import type { MergeEntry } from '../execute/entry';
import type { MergePorts, StoredRecord } from '../execute/ports';

export interface MemorySeed<R> {
	/** The records, by id. */
	records: Record<string, R>;
	/** Per kind, which record each referring item points at. */
	references?: Record<string, Record<string, string>>;
	now?: Date;
}

export interface Memory<R> {
	ports: MergePorts<R>;
	/** Moves the clock forward. */
	advance(ms: number): void;
	/** How many writing calls the ports got, lease calls included. */
	writes(): number;
	/** A copy of the records, their marks and the references, as they are. */
	dump(): {
		records: Record<string, StoredRecord<R>>;
		references: Record<string, Record<string, string>>;
	};
	/** An edit of the application, not counted in `writes`. Changes the version. */
	edit(id: string, change: (record: R) => void): void;
	/** A reference the application adds or repoints, not counted in `writes`. */
	refer(kind: string, itemId: string, recordId: string): void;
}

/** Ports kept in memory, to try a merge or to test the rules of an application. */
export const memoryPorts = <R extends object>(
	seed: MemorySeed<R>,
): Memory<R> => {
	const records = new Map<string, StoredRecord<R>>(
		Object.entries(seed.records).map(([id, record]) => [
			id,
			{ record: structuredClone(record) },
		]),
	);
	const references = structuredClone(seed.references ?? {});
	const journal = new Map<string, MergeEntry>();
	const leases = new Map<string, { holder: string; expiresAt: number }>();
	const versions = new Map<string, number>();
	const versionOf = (id: string): number => versions.get(id) ?? 0;
	const bump = (id: string) => versions.set(id, versionOf(id) + 1);
	let time = (seed.now ?? new Date(0)).getTime();
	let writes = 0;
	const stored = (id: string): StoredRecord<R> => {
		const found = records.get(id);
		if (!found) throw new Error('memoryPorts: no such record');
		return found;
	};
	const mine = (ids: readonly string[], holder: string): boolean =>
		ids.every((id) => leases.get(id)?.holder === holder);

	const ports: MergePorts<R> = {
		clock: { now: () => new Date(time) },
		store: {
			load: async (id) => {
				const found = records.get(id);
				return found && { ...structuredClone(found), version: versionOf(id) };
			},
			write: async (id, patch, version) => {
				writes += 1;
				if (version !== versionOf(id)) return false;
				const record = stored(id).record as Record<string, unknown>;
				Object.assign(record, structuredClone(patch.set));
				for (const field of patch.unset) delete record[field];
				bump(id);
				return true;
			},
			close: async (id, keptId) => {
				writes += 1;
				stored(id).mergedInto = keptId;
			},
			reopen: async (id) => {
				writes += 1;
				delete stored(id).mergedInto;
			},
		},
		journal: {
			create: async (entry) => {
				writes += 1;
				journal.set(entry.id, structuredClone(entry));
			},
			save: async (entry) => {
				writes += 1;
				journal.set(entry.id, structuredClone(entry));
			},
			get: async (id) => structuredClone(journal.get(id)),
			list: async (recordId) =>
				structuredClone(
					[...journal.values()].filter(
						(entry) => entry.keptId === recordId || entry.closedId === recordId,
					),
				),
		},
		lease: {
			take: async (ids, holder, now, expiresAt) => {
				writes += 1;
				const held = ids.some((id) => {
					const lease = leases.get(id);
					return (
						lease && lease.holder !== holder && lease.expiresAt > now.getTime()
					);
				});
				if (held) return false;
				for (const id of ids)
					leases.set(id, { holder, expiresAt: expiresAt.getTime() });
				return true;
			},
			renew: async (ids, holder, expiresAt) => {
				writes += 1;
				if (!mine(ids, holder)) return false;
				for (const id of ids)
					leases.set(id, { holder, expiresAt: expiresAt.getTime() });
				return true;
			},
			release: async (ids, holder) => {
				writes += 1;
				for (const id of ids)
					if (leases.get(id)?.holder === holder) leases.delete(id);
			},
		},
		references: Object.keys(references).map((kind) => {
			const items = references[kind] ?? {};
			return {
				kind,
				list: async (recordId) =>
					Object.keys(items)
						.filter((id) => items[id] === recordId)
						.sort(),
				move: async (ids, from, to) => {
					writes += 1;
					for (const id of ids) if (items[id] === from) items[id] = to;
				},
			};
		}),
	};

	return {
		ports,
		advance: (ms) => {
			time += ms;
		},
		writes: () => writes,
		dump: () =>
			structuredClone({
				records: Object.fromEntries(records),
				references,
			}),
		edit: (id, change) => {
			change(stored(id).record);
			bump(id);
		},
		refer: (kind, itemId, recordId) => {
			const items = references[kind];
			if (!items) throw new Error('memoryPorts: no such reference kind');
			items[itemId] = recordId;
		},
	};
};

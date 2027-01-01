import { defineMerge } from '../merge/define';
import { type Memory, memoryPorts } from '../testing/memory';
import type { Context } from './context';
import { createMergeExecutor } from './executor';

export interface Contact {
	id: string;
	name?: string;
	email?: string;
	phone?: string | null;
	since?: Date;
	note?: string;
	locked?: boolean;
}

export const merger = defineMerge<Contact>({
	id: (contact) => contact.id,
	fields: ['name', 'email', 'phone', 'since', 'note'],
	rules: [{ code: 'LOCKED', refuses: (a, b) => !!(a.locked || b.locked) }],
});

export const records = (): Record<string, Contact> => ({
	a: { id: 'a', name: 'Sam', email: 'sam@example.com', phone: null },
	b: {
		id: 'b',
		name: 'Samuel',
		phone: '0612345678',
		since: new Date('2020-01-02'),
		note: 'b',
	},
	c: { id: 'c', name: 'S.', note: 'c' },
});

export const seed = () =>
	memoryPorts<Contact>({
		records: records(),
		references: {
			orders: { o1: 'a', o2: 'b', o3: 'b' },
			notes: { n1: 'b', n2: 'c' },
		},
	});

export const world = (memory: Memory<Contact> = seed()) => {
	let next = 0;
	const newId = () => `id-${memory.writes()}-${next++}`;
	const context: Context<Contact> = {
		merger,
		ports: memory.ports,
		leaseMs: 1000,
		newId,
	};
	const executor = createMergeExecutor(merger, memory.ports, {
		leaseMs: 1000,
		newId,
	});
	/** The plan of two records as the store has them. */
	const plan = async (
		one: string,
		two: string,
		options?: Parameters<typeof merger.planMerge>[2],
	) => {
		const first = await memory.ports.store.load(one);
		const second = await memory.ports.store.load(two);
		if (!first || !second) throw new Error('world: no such record');
		return merger.planMerge(first.record, second.record, options);
	};
	const merge = async (kept: string, closed: string) => {
		const report = await executor.execute(
			await plan(kept, closed, { keep: kept }),
			{ apply: true },
		);
		return { ...report, mergeId: report.mergeId ?? '' };
	};
	const entry = async (mergeId: string) => {
		const found = await memory.ports.journal.get(mergeId);
		if (!found) throw new Error('world: no such merge');
		return found;
	};
	return { memory, context, executor, plan, merge, entry };
};

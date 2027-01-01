import { describe, expect, test } from 'bun:test';
import { memoryPorts } from './memory';

const seed = () =>
	memoryPorts<{ name: string }>({
		records: { a: { name: 'x' } },
		references: { orders: { o1: 'a', o2: 'b' } },
	});

describe('memoryPorts', () => {
	test('hands out copies', async () => {
		const memory = seed();
		const stored = await memory.ports.store.load('a');
		if (stored) stored.record.name = 'changed';
		expect(memory.dump().records['a']?.record.name).toBe('x');
	});

	test('moves only what still points at the source', async () => {
		const memory = seed();
		await memory.ports.references[0]?.move(['o1', 'o2'], 'a', 'c');
		expect(memory.dump().references['orders']).toEqual({ o1: 'c', o2: 'b' });
		expect(memory.writes()).toBe(1);
	});

	test('refuses a write of a version that is gone', async () => {
		const memory = seed();
		const { store } = memory.ports;
		const first = await store.load('a');
		memory.edit('a', (record) => {
			record.name = 'edited';
		});
		const patch = { set: { name: 'z' }, unset: [] };
		expect(await store.write('a', patch, first?.version)).toBe(false);
		expect(memory.dump().records['a']?.record.name).toBe('edited');
		const second = await store.load('a');
		expect(await store.write('a', patch, second?.version)).toBe(true);
		expect(await store.write('a', patch, second?.version)).toBe(false);
	});

	test('a lease is all or nothing', async () => {
		const { ports } = seed();
		const now = new Date(0);
		const later = new Date(10);
		expect(await ports.lease.take(['a'], 'one', now, later)).toBe(true);
		expect(await ports.lease.take(['b', 'a'], 'two', now, later)).toBe(false);
		expect(await ports.lease.take(['b'], 'three', now, later)).toBe(true);
		expect(await ports.lease.renew(['a', 'b'], 'one', later)).toBe(false);
	});

	test('refuses what it was not seeded with', async () => {
		const memory = seed();
		await expect(memory.ports.store.reopen('z')).rejects.toThrow(
			'no such record',
		);
		expect(() => memory.refer('notes', 'n', 'a')).toThrow('no such reference');
	});
});

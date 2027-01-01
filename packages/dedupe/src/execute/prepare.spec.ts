import { describe, expect, test } from 'bun:test';
import { prepare } from './prepare';
import { world } from './world.fixtures';

describe('prepare', () => {
	test('writes nothing and records what an undo needs', async () => {
		const { context, memory, plan } = world();
		const { entry, toMove } = await prepare(
			context,
			await plan('a', 'b', { keep: 'a' }),
		);
		expect(memory.writes()).toBe(0);
		expect(entry.before.kept['phone']).toEqual({ present: true, value: null });
		expect(entry.before.closed['email']).toEqual({ present: false });
		expect(Object.keys(entry.after)).toEqual(['phone', 'since', 'note']);
		expect(entry.held).toEqual({ orders: ['o1'], notes: [] });
		expect(toMove).toEqual({ orders: ['o2', 'o3'], notes: ['n1'] });
	});

	test('refuses an id that refers to both records', async () => {
		const { context, memory, plan } = world();
		const [orders] = memory.ports.references;
		if (!orders) throw new Error('no source');
		context.ports = {
			...memory.ports,
			references: [{ ...orders, list: async () => ['shared'] }],
		};
		await expect(prepare(context, await plan('a', 'b'))).rejects.toMatchObject({
			code: 'AMBIGUOUS_REFERENCE',
		});
	});
});

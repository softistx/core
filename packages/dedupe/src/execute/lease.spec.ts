import { describe, expect, test } from 'bun:test';
import { withLease } from './lease';
import { world } from './world.fixtures';

describe('withLease', () => {
	test('refuses a second holder until the first expires', async () => {
		const { context, memory } = world();
		await memory.ports.lease.take(
			['a'],
			'dead',
			memory.ports.clock.now(),
			new Date(memory.ports.clock.now().getTime() + 1000),
		);
		await expect(
			withLease(context, ['a', 'b'], async () => 1),
		).rejects.toMatchObject({ code: 'LEASE_HELD' });
		memory.advance(1001);
		await expect(withLease(context, ['a', 'b'], async () => 1)).resolves.toBe(
			1,
		);
	});

	test('stops a run whose expired lease was taken over', async () => {
		const { context, memory } = world();
		const run = withLease(context, ['a'], async (guard) => {
			memory.advance(context.leaseMs + 1);
			// Somebody else takes the record, works and lets it go.
			await withLease(context, ['a'], async () => undefined);
			await guard();
		});
		await expect(run).rejects.toMatchObject({ code: 'LEASE_LOST' });
	});

	test('keeps an expired lease that nobody took', async () => {
		const { context, memory } = world();
		await expect(
			withLease(context, ['a'], async (guard) => {
				memory.advance(context.leaseMs + 1);
				await guard();
				return 'done';
			}),
		).resolves.toBe('done');
	});
});

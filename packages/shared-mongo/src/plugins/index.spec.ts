import { describe, expect, test } from 'bun:test';
import * as root from '../index';
import { softDelete } from './soft-delete';

describe('softDelete', () => {
	test('is exported from the package root', () => {
		expect((root as Record<string, unknown>)['softDelete']).toBe(softDelete);
	});

	// Applying every plugin of the object must not turn soft delete on for a
	// schema that never asked for it.
	test('is not one of MONGOOSE_PLUGINS', () => {
		expect(Object.values(root.MONGOOSE_PLUGINS)).not.toContain(softDelete);
	});
});

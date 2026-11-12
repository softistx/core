import { z } from 'zod';

/**
 * The HTTP methods a path entry may name, as explicit optional properties of
 * `entry` (not a record, so JSON-Schema-aware editors can suggest them).
 * `.strict()`, so a typo'd method fails validation. The one list both the full
 * and the restricted schema are made from.
 */
export function methodMap<T extends z.ZodType>(entry: T) {
	return z
		.object({
			GET: entry.optional(),
			POST: entry.optional(),
			PUT: entry.optional(),
			PATCH: entry.optional(),
			DELETE: entry.optional(),
			HEAD: entry.optional(),
			OPTIONS: entry.optional(),
			CONNECT: entry.optional(),
			TRACE: entry.optional(),
			/** IETF draft safe-method-with-body — GET semantics with a request body. */
			QUERY: entry.optional(),
		})
		.strict();
}

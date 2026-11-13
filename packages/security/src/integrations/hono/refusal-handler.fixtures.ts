import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { PolicyRefusal } from './policy-refusal';

/**
 * The smallest error handler that does what the README asks of an app's own:
 * a `PolicyRefusal` answers its status with its `messageKey` (and, for the
 * specs, its `debugMessage`); any other `HTTPException` its status; anything
 * else 500.
 */
export function answerRefusal(err: Error, c: Context): Response {
	if (PolicyRefusal.is(err)) {
		return c.json(
			{ message: err.messageKey, debugMessage: err.debugMessage },
			err.status,
		);
	}
	if (err instanceof HTTPException) {
		return c.json({ message: err.message }, err.status);
	}
	return c.json({ error: err.message }, 500);
}

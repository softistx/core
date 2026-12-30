# Troubleshooting

## `errors.validation-failed`

**When:** a route using `zErrorHandling` answers 400.
**Why:** the request did not parse against the Zod schema.
**Fix:** read `debugMessage`, which holds the Zod result as JSON.

## The response shows a key such as `errors.not-found`

**When:** `err.message` is sent to the client.
**Why:** the message of a `CustomException` is a key, not a sentence.
**Fix:** render it with `translate` from `@softistx/i18n`.

## `c.status` rejects the error code

**When:** an error handler passes `err.errorCode` as the status.
**Why:** `errorCode` is a string such as `NOT_FOUND`.
**Fix:** pass `err.code`, the number.

## `isPolicyRefusal` returns `false` for an error with the right fields

**When:** the error was built by hand.
**Why:** it lacks the `POLICY_REFUSAL` brand, or is not an `Error`.
**Fix:** set `[POLICY_REFUSAL]: true` on an `Error` instance.

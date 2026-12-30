# Exceptions

`CustomException` carries an HTTP status, a symbolic error code and a message
key.

```ts
import { CustomException } from '@softistx/shared-exceptions';

throw CustomException.notFound({ message: 'errors.not-found' });
```

```ts
new CustomException(message?, code = 400, options?, debugMessage?)
new CustomException({ message, code, options, debugMessage })
CustomException.from(params)
```

Fields: `code` (HTTP status, a number), `errorCode` (`ErrorCode`), `options`,
`debugMessage`. `message` is a `LocaleKey`, or `''` when omitted. `name` is
`'Error'`.

Factories take `{ message?, options?, debugMessage? }`:

| Factory | `code` | `errorCode` |
| --- | --- | --- |
| `badRequest` | 400 | `BadRequest` |
| `validationError` | 400 | `ValidationError` |
| `unauthenticated`, `unauthorized` | 401 | `Unauthenticated` |
| `forbidden` | 403 | `Forbidden` |
| `notFound` | 404 | `NotFound` |
| `conflict` | 409 | `Conflict` |
| `internal` | 500 | `InternalServerError` |
| `serviceUnavailable` | 503 | `ServiceUnavailable` |

An unmapped numeric status gives `InternalServerError` from 500 up and
`BadRequest` below. An unmapped string code gives 400.

## Rendering in Hono

```ts
import { translate } from '@softistx/i18n';
import { CustomException } from '@softistx/shared-exceptions';
import { Hono } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

const app = new Hono();
app.onError((err, c) => {
	if (err instanceof CustomException) {
		return c.json(
			{ error: err.errorCode, message: translate(err.message as never) },
			err.code as ContentfulStatusCode,
		);
	}
	return c.json({ error: 'INTERNAL_SERVER_ERROR' }, 500);
});
```

## Zod validation

`zErrorHandling` is the hook argument of `zValidator`:

```ts
import { zValidator } from '@hono/zod-validator';
import { zErrorHandling } from '@softistx/shared-exceptions';
import { Hono } from 'hono';
import { z } from 'zod';

new Hono().post(
	'/',
	zValidator('json', z.object({ name: z.string() }), zErrorHandling),
	(c) => c.json(c.req.valid('json')),
);
```

A failed parse throws `badRequest` with message `'errors.validation-failed'`
and the result as JSON in `debugMessage`.

## Policy refusals

`isPolicyRefusal(err)` is true for an `Error` branded with `POLICY_REFUSAL` that
has a `status` from 400 to 599, a `messageKey` and an `errorCode`
(`PolicyRefusalShape`).

```ts
import { isPolicyRefusal } from '@softistx/shared-exceptions';

export function toBody(err: unknown) {
	if (isPolicyRefusal(err)) {
		return { status: err.status, code: err.errorCode, key: err.messageKey };
	}
	throw err;
}
```

# Errors: `createMaskError` and `createFormatError`

The directives, `requireUser` and `can` throw a **denial**: a `GraphQLError`
that carries its own code and HTTP status, so any server answers it right.
Services throw `CustomException` (from `@softistx/shared-exceptions`), and
`@nxgt/ory-sdk` throws `OryUnavailable` when Ory cannot answer. Neither of
those is a `GraphQLError`, so a server has to be told how to answer them —
and how to translate a denial's message with your resources. These two
functions do it — one for Yoga, one for Apollo Server.

## Denials

```ts
import { denial } from '@softistx/shared-graphql';
import { ErrorCode } from '@softistx/shared-exceptions';

throw denial(ErrorCode.NotFound, 'notes.errors.not-found');
```

| Code | `extensions.http.status` | Thrown by |
| --- | --- | --- |
| `UNAUTHENTICATED` | 401 | `@permission`, `@authenticated`, `requireUser`, `can`, with no caller |
| `FORBIDDEN` | 403 | `@permission(onDeny: FORBIDDEN)`; `@authenticated(type:)` for a caller of another type |
| `NOT_FOUND` | 404 | `@permission`, by default |

The second argument is an i18n key — `errors.unauthenticated`,
`errors.insufficient-permissions` or `errors.not-found` when omitted. The
message is that key translated with `@softistx/i18n`'s own resources, in the
request's language when one is known; a key those resources do not hold stays
as it is. `createMaskError(translate)` and `createFormatError(translate)`
translate it again with yours, and keep its code and status.

`denialMessageKey(error)` returns that key, for a mask of your own; the key is
never serialised to the client.

**Without `createMaskError`**, Yoga answers a denial with its status — it is
a `GraphQLError` thrown on purpose, which Yoga's default mask lets through.

## Yoga

```ts
import { createMaskError } from '@softistx/shared-graphql';
import { translate } from './i18n';

createYoga({ maskedErrors: { maskError: createMaskError(translate) } });
```

## Apollo Server

```ts
import { createFormatError } from '@softistx/shared-graphql';

new ApolloServer({ formatError: createFormatError(translate, isProduction) });
```

## What a client receives — Yoga, through `createMaskError`

| Thrown | `extensions.code` | HTTP status (`extensions.http`, not in the body) | message |
| --- | --- | --- | --- |
| a `denial()` | its code | 401, 403 or 404 | its key, translated with your `translate` |
| a `@softistx/security` 5.0 `PolicyRefusal` | its `errorCode` | its `status` | `messageKey`, translated |
| `CustomException.unauthenticated()` | `UNAUTHENTICATED` | 401 | translated key |
| `CustomException.forbidden()` | `FORBIDDEN` | 403 | translated key |
| `CustomException.notFound()` | `NOT_FOUND` | 404 | translated key |
| any other `CustomException` | its `errorCode` | its status | translated key |
| a Mongoose error | through `castError` | its status | translated key |
| `OryUnavailable` | `SERVICE_UNAVAILABLE` | 503 | `ory: keto is unavailable` (`debugMessage` per the rule below) |
| a `GraphQLError` thrown on purpose | its own | its own | its own |
| a plain `Error` a resolver threw | `INTERNAL_SERVER_ERROR` | — | the mask message |

`debugMessage` is a development aid and never reaches a client in production. Which switch decides depends on where the error comes from:

- a resolver error, through `createMaskError`: the `isDev` the app passes to `maskedErrors`;
- `useOryAuth`'s outage (thrown while the context is built): `NODE_ENV === 'development'` only. `test` does not count, because this is a leak to a client; the Sandbox page, a convenience, also accepts `test`;
- Apollo, through `createFormatError`: its `production` argument (left out means debug).

`debugMessage` (and an unexpected error's original) reach the client only when Yoga's `isDev` is true, and Yoga does not derive `isDev` from `NODE_ENV` for a custom `maskError`: pass `maskedErrors: { maskError, isDev: process.env.NODE_ENV === 'development' }`.

```json
{
	"errors": [
		{
			"message": "Could not find the requested resource.",
			"path": ["note"],
			"locations": [{ "line": 1, "column": 3 }],
			"extensions": { "code": "NOT_FOUND" }
		}
	]
}
```

The response's HTTP status is 404 here: Yoga answers the highest
`extensions.http.status` among the response's errors, and leaves `http` out of
the body.
Every error `createMaskError` builds keeps the `path` and `locations` of the
one Yoga handed it.

## What a client receives — Apollo, through `createFormatError`

| Thrown | `extensions.code` | message |
| --- | --- | --- |
| a `denial()` | its code (`http.status` answers the transport) | its key, translated with your `translate` |
| a `CustomException` or a Mongoose error | its `errorCode` (plus `debugMessage` outside production) | translated key |
| `OryUnavailable` | `SERVICE_UNAVAILABLE`, `http: { status: 503 }` in `extensions` | `ory: keto is unavailable` |
| an Apollo validation or parse error | its own (plus `debugMessage` outside production) | translated `errors.<code>` |
| a `GraphQLError` thrown on purpose | its own | its own |
| anything else, outside production | as Apollo formats it | as Apollo formats it |
| anything else, in production | `INTERNAL_SERVER_ERROR` | `Unexpected error.` |

`formatError` shapes the error body; it does not set the response's status,
so `http.status` is information for the client, not the transport's answer.

### In production

The second argument, `production`, hides every internal detail from the
client:

- an unexpected error — a plain `Error` a resolver threw, or anything thrown
  that is not an `Error` — answers `Unexpected error.` with
  `INTERNAL_SERVER_ERROR`, its `path` and `locations` kept, as
  `createMaskError` masks it under Yoga;
- no error carries `extensions.debugMessage` or `extensions.stacktrace`,
  whatever set them — a `CustomException`'s `debugMessage`, the text of an
  Apollo validation error, an outage's cause, a `GraphQLError` of your own.

```ts
new ApolloServer({
	formatError: createFormatError(translate, process.env.NODE_ENV === 'production'),
});
```

```json
{
	"errors": [
		{
			"message": "Unexpected error.",
			"locations": [{ "line": 1, "column": 3 }],
			"path": ["note"],
			"extensions": { "code": "INTERNAL_SERVER_ERROR" }
		}
	]
}
```

Left out or `false`, the client receives everything above, `debugMessage` and
the stack trace included. Log on the server what you need to read there: the
client no longer carries it in production.

## A policy refusal

The `PolicyRefusal` of `@softistx/security` 5.0 is recognised by its registered
brand symbol (no import of `@softistx/security`). Both builders translate its
`messageKey`, set `extensions.code` to its `errorCode` and `extensions.http.status`
to its `status`; `debugMessage` is kept only in development. `createFormatError`
sets `http.status` for a refusal although its `CustomException` branch does not:
this is deliberate, so a 401 or 503 reaches the client's HTTP status.

```ts
// thrown with status 403, messageKey 'errors.forbidden', errorCode 'FORBIDDEN'
// -> { message: 'Forbidden', extensions: { code: 'FORBIDDEN', http: { status: 403 } } }
```

## An outage is a 503, never a denial

Kratos, Hydra or Keto failing to answer is not "anonymous" and not "denied".
Answering it as either would lock every caller out in silence — or, for a
check that defaulted open, let everyone in. So `OryUnavailable` is never caught
as a refusal anywhere in this package, and both functions answer it
`SERVICE_UNAVAILABLE` — with HTTP 503 under Yoga — which a client can retry.

It is recognised by class, and also by its name and shape: an install that
ends up with two copies of `@nxgt/ory-sdk` throws an `OryUnavailable` whose
class is not the one this package imported, and that must still be a 503
rather than a masked 500. `isOryUnavailable(error)` is the test, and
`serviceUnavailableError(error, debug = false)` builds the 503 `GraphQLError` both
use (`debugMessage` only when `debug` is true) — exported for a server that writes its own `maskError`:

```ts
import { isOryUnavailable, serviceUnavailableError } from '@softistx/shared-graphql';
import { GraphQLError } from 'graphql';
import type { MaskError } from 'graphql-yoga';

const maskError: MaskError = (error, message, isDev) => {
	const original = error instanceof GraphQLError ? error.originalError : error;
	if (isOryUnavailable(original)) {
		const unavailable = serviceUnavailableError(original, isDev === true);
		// Rebuilt at the failed field, so the client keeps `path` and `locations`.
		if (!(error instanceof GraphQLError)) return unavailable;
		return new GraphQLError(unavailable.message, {
			nodes: error.nodes ?? null,
			source: error.source,
			positions: error.positions,
			path: error.path,
			extensions: unavailable.extensions,
		});
	}
	// …
};
```

`serviceUnavailableError` has no location of its own: returned as it is, the
error reaches the client without `path` or `locations`.

`oryUnavailableError`, which `useOryAuth` throws when it cannot resolve the
caller, wraps `serviceUnavailableError` and adds the rule that decides
`debugMessage` there: `process.env.NODE_ENV === 'development'`.

## Internal messages stay internal

graphql-js wraps every error a resolver throws in a `GraphQLError`. A wrapper
around a plain `Error` — a driver's `connect ECONNREFUSED 10.0.0.5:27017` — is
replaced by the mask message, as Yoga's default mask does; its `path` and `locations` are kept.
In development (`isDev`) the original is in `extensions.debugMessage`; Yoga does not
derive `isDev` from `NODE_ENV` for a custom `maskError`, so pass
`maskedErrors: { maskError, isDev: process.env.NODE_ENV === 'development' }`.

A `GraphQLError` you throw yourself, and every validation error, passes as is.

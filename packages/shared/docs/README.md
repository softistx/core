# @softistx/shared documentation

| Page | Read it when |
| --- | --- |
| [Helpers](guide/helpers.md) (`./helpers`) | you need object, date, password, PKCE, pagination or sort utilities |
| [Models](guide/models.md) (`./models`) | you read the caller from headers or validate shared input shapes |
| [Types](guide/types.md) (`./types`) | you type a token principal, mail options or permission keys |
| [Caching](guide/caching.md) (`./caching`) | you add HTTP cache headers to Hono responses |
| [Troubleshooting](troubleshooting.md) | you have an error message in front of you |

The root `@softistx/shared` re-exports these four subpaths, plus
`@softistx/shared-events/core`, `@softistx/shared-logging` and the constants
`TOKEN_KEYS` and `AUTH_KEYS`.

# @softistx/shared-logging

The Winston logger every `@softistx/*` package and every app in the two consumer
repositories writes through, plus the Hono request-logging middleware.

It has **no internal dependencies** — it sits at the bottom of the layering, so
anything may log without creating a cycle.

## Install

```bash
bun add @softistx/shared-logging
```

Private, on npm.softistx.com: add the `@softistx` scope to `bunfig.toml`, with the registry token (`NPM_REGISTRY_TOKEN`):

```toml
[install.scopes]
"@softistx" = { url = "https://npm.softistx.com/", token = "$NPM_REGISTRY_TOKEN" }
```

TypeScript is a peer:
`^6.0.3 || ^7.0.0`, the same range in every `@softistx/*` package, so the set
installs with either.

## Usage

```ts
import {
	createLogger,
	logger,
	getLogger,
	loggerProvider,
	type Logger,
} from '@softistx/shared-logging';

const log: Logger = createLogger({ name: 'orders-api', tag: 'orders' });
log.info('ready');

app.use('*', loggerProvider());
getLogger().info('from a service, uses the request logger when there is one');
```

| Export | What it is |
| --- | --- |
| `createLogger({ name, tag?, disableConsole? })` | a Winston logger that writes `logs/<name>-%DATE%.log`, rotating daily, kept 14 days |
| `logger` | the default instance, `name: 'server'` |
| `getLogger()` | the request logger from Hono context, or `logger` outside a request |
| `loggerProvider()` | Hono middleware: `ctx.set('logger', …)` with a child logger carrying `requestId` (the context's own, else a fresh UUIDv7) |
| `Logger` | this package's export of Winston's type |

`Logger` is this package's export, not `winston.Logger`. Naming winston's type
through a nested `node_modules` is what `tsc` refuses to emit (TS2883) for a
consumer installing from the registry.

Level comes from `LOG_LEVEL`, default `info`. The label is `tag`, else
`LOG_TAG`, else `'app'`. Both are read when a logger is created, so `LOG_TAG`
also names the default `logger`, `getLogger()` and the request logger.
Pass `disableConsole: true` to keep only the file transport.

## Line format

The sample lines come from a logger created without `tag`:

```
[2026-06-10 22:40:20] [app] [info] ready
[2026-06-10 22:40:20] [app] [info] [requestId=01a1135f-fc30-779d-bd81-e43fc2cfb636] from the handler
```

`[timestamp] [label] [level] message`. A logger that carries a `requestId` (the
one `loggerProvider()` puts on the context, so `getLogger()` inside a request)
adds ` [requestId=<id>]` after the level; a line without one is unchanged. The
timestamp pattern is `YYYY-DD-MM HH:mm:ss` — day before month — as it has always
been; parsers may depend on it.

## Things that bite

- **`logs/` is relative to the process's working directory**, not to this
  package. It must exist and be writable before the first line is written; a
  container that mounts nothing there will crash on startup, not degrade
  quietly.
- **Importing the package constructs the default `logger`.** Even a process
  that only wanted `createLogger` still opens `logs/server-*.log`. Create the
  directory before the first import.
- **`loggerProvider` does not replace the process logger.** `getLogger()`
  reads the context when a request is in flight and falls back to `logger`
  otherwise. A module-scope `const log = getLogger()` captures the fallback
  forever — call it inside the handler.

## Upgrading to 2.0.0

The default label is now `app` for every logger: `createLogger` without `tag`,
the default `logger`, `getLogger()` and the request logger. To keep your
previous label, set `LOG_TAG=<previous label>` in the environment, or pass
`tag` per logger. `tag` wins over `LOG_TAG`.

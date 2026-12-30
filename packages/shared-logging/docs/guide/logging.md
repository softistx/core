# Logging

A Winston logger with daily file rotation, plus a Hono request logger. It uses
Bun APIs, so it runs on Bun.

```ts
import { createLogger } from '@softistx/shared-logging';

const log = createLogger({ name: 'orders-api', tag: 'orders' });
log.info('ready');
```

| Option | Type | Default | Effect |
| --- | --- | --- | --- |
| `name` | `string` | required | writes `logs/<name>-%DATE%.log`, rotated daily, kept 14 days |
| `tag` | `string` | `LOG_TAG`, else `'app'` | the label on each line |
| `disableConsole` | `boolean` | `false` | file output only |

The level comes from `LOG_LEVEL` (default `info`). `logger` is a default
instance named `server`. `Logger` is the type to annotate with.

Line format: `[YYYY-DD-MM HH:mm:ss] [label] [level] message` (day before month),
with ` [requestId=<id>]` after the level when the logger carries one.

## Request logger

`getLogger()` reads the Hono context, so add `contextStorage()`:

```ts
import { getLogger, loggerProvider } from '@softistx/shared-logging';
import { Hono } from 'hono';
import { contextStorage } from 'hono/context-storage';

const app = new Hono();
app.use(contextStorage());
app.use(loggerProvider());
app.get('/', (c) => {
	getLogger().info('from the handler');
	return c.text('ok');
});
```

`loggerProvider()` puts a child logger on the context as `logger`, carrying the
context's `requestId` or a new UUIDv7. Without a request context, `getLogger()`
returns `logger`.

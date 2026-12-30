# Caching

A Hono middleware that sets cache headers on successful JSON responses, from
`@softistx/shared/caching`. It needs `contextStorage()`.

```ts
import { cache } from '@softistx/shared/caching';
import { Hono } from 'hono';
import { contextStorage } from 'hono/context-storage';

const app = new Hono();
app.use(contextStorage());
app.get('/articles', cache({ prefix: 'articles', maxAge: 60 }), (c) =>
	c.json({ data: [{ id: '1' }] }),
);
```

| Option | Type | Default | Effect |
| --- | --- | --- | --- |
| `prefix` | `string` | none | goes into the generated ETag |
| `generateEtag` | `(context) => string` | from the body | your own ETag |
| `maxAge` | `number` | `3600` | `Cache-Control: public, max-age=…` |

It acts on status 200 for `GET`, `QUERY`, and `POST` to a path containing
`/search`. It handles a `{ data: [...] }` page, a list, or (for `GET`) a single
entity. A failure is logged and the response is left as it was.

The utilities behind it are exported too: `getLastModifiedDate`,
`extractLastModifiedDateFromList`, `getField`, `checkEntityForCaching`,
`checkListForCaching`, `checkPageForCaching`, `generateEntityEtag` and
`generateEtagForList`.

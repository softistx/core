# Helpers

Utilities from `@softistx/shared/helpers`. Several use Bun APIs.

```ts
import { cleanObject, PASSWORD_UTILS, pick } from '@softistx/shared/helpers';

const patch = cleanObject({ name: 'Ada', age: undefined });
const hash = await PASSWORD_UTILS.hash('secret');
const ok = await PASSWORD_UTILS.match('secret', hash);
const subset = pick({ a: 1, b: 2 }, ['a']);
```

| Group | Exports |
| --- | --- |
| objects | `pick`, `omit`, `cast`, `castAsync`, `cleanObject(obj, cleanNulls = false)`, `assign`, `nonNullable`, `toCamelCase`, `toSnakeCase`, `parseMultipart` |
| async | `delay`, `unwrap` (returns `{ data, error }`), `safeCall` (returns `null` on failure and logs) |
| dates | `buildDateRangeFilter`, `formatHttpDate`, `croner` |
| strings and ids | `toObjectId`, `toObjectIds`, `isNumericString`, `objectFromString` (`{}` on bad JSON), `hexaHash`, `normalizeUrl`, `STRINGS_UTILS`, `REGEX`, `PARAMS` |
| security | `PASSWORD_UTILS`, `generateOAuthState`, `verifyOAuthState`, `PKCE_METHODS`, `generateCodeVerifier`, `generateCodeChallenge`, `verifyPkce`, `base64urlEncode` |
| scopes | `SCOPE_PREFIX`, `scopeAuthority`, `scopeAuthorities`, `parseScopeAuthority`, `isScopeAuthority` |
| Redis | `KEYS`, `publishTo(channel)(value)` |
| web | `searchParams`, `searchParam`, `buildStaticFilesRoutes`, `renderTemplate` (Handlebars, escapes HTML unless `escape: false`), `AUDIT_OMIT_FIELDS`, `EVENTS`, `EXPIRATION` |

`assign` changes `target` and returns nothing. `expr` and `parseFunction` build
code with `new Function`: never pass them user input.

## Pagination and sort

```ts
import {
	buildSort,
	extractPaginationParams,
	SortOrder,
} from '@softistx/shared/helpers';
import { Hono } from 'hono';

new Hono().get('/items', (c) => {
	const { page, size } = extractPaginationParams(c.req);
	const sort = buildSort([{ key: 'name', order: SortOrder.ASC }]);
	return c.json({ page, size, sort });
});
```

`page` defaults to `0` and `size` to `20`. `paginated` is
`Boolean(value ?? 'true')`, so the query `paginated=false` is still `true`.
`extractCursorPaginationParams`, `encodeCursor` and `decodeCursor` serve cursor
pagination. `buildSort` returns `undefined` or a `{ field: 1 | -1 }` record.

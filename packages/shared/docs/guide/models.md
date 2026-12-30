# Models

Domain shapes and Zod schemas from `@softistx/shared/models`.

```ts
import { PrincipalSchema, USER_HEADERS } from '@softistx/shared/models';

export function principalFrom(headers: Headers) {
	return PrincipalSchema.parse({
		id: headers.get(USER_HEADERS.ID) ?? undefined,
		username: headers.get(USER_HEADERS.USERNAME) ?? undefined,
	});
}
```

- `Principal` and `PrincipalSchema`: the caller as a gateway's `X-User-*`
  headers describe it. All fields are optional.
- `USER_HEADERS`: the header names.
- `DateRangeFilter` and `DateRangeFilterSchema` (`from`, `to`); an invalid range
  fails with `Invalid date range`.
- `StringArrayFilter` (`values`, `operator: 'or' | 'and'`), `ListStringPatch`
  (`replace`, `add`, `remove`), `IEvent<T>`.

For the caller described by an access token, use `TokenPrincipal` from
[types](types.md). The two are different shapes.

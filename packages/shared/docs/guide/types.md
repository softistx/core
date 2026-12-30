# Types

Type-only helpers from `@softistx/shared/types`.

```ts
import type { PermissionKey, TokenPrincipal } from '@softistx/shared/types';

const key: PermissionKey<'article'> = 'article.find_many';
export function subjectOf(principal: TokenPrincipal) {
	return principal.sub ?? principal.uid;
}
```

| Type | What it is |
| --- | --- |
| `TokenPrincipal` | caller from an access token: `sub`, `uid`, `scope`, `roles`, `permissions`, … all optional |
| `User` | the user attached to a `TokenPrincipal` |
| `SendMailOptions` | mail options |
| `PermissionKey<T>` | `T.create`, `T.update`, `T.delete`, `T.find_one`, `T.find_many` |
| `Nullable`, `Optional`, `Maybe` | nullability wrappers |
| `Path`, `FlatObject` | dotted-path types |

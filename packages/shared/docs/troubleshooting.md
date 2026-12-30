# Troubleshooting

## `Expected non-nullable value, got undefined`

**When:** `nonNullable(value, context)`. A `TypeError`; the context name
(`value` by default) and `null` or `undefined` vary.
**Why:** the value is missing.
**Fix:** check where it comes from, or name the context to find it.

## `Invalid date range`

**When:** parsing with `DateRangeFilterSchema`.
**Why:** `from` is later than `to`.
**Fix:** swap the two values.

## `Context is not available`

**When:** logged while the `cache` middleware runs, or thrown by a caching
utility. `ETag` and `Last-Modified` are not set.
**Why:** Hono's `contextStorage()` middleware is missing.
**Fix:** `app.use(contextStorage())` before the routes.

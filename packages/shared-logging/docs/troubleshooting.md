# Troubleshooting

The package throws no errors of its own. These are the symptoms to check.

## Request lines carry no `requestId`

**When:** `getLogger()` is used inside a handler.
**Why:** `contextStorage()` or `loggerProvider()` is not installed, so the
default `logger` is returned. A logger taken at module scope stays the default.
**Fix:** install both middlewares and call `getLogger()` inside the handler.

## `logs/server-<date>.log` appears unexpectedly

**When:** the package, or a package that re-exports it, is imported.
**Why:** the default `logger` is created on import.
**Fix:** none needed; make sure the working directory is writable.

## No file appears where you look for it

**When:** the process runs from another directory.
**Why:** `logs/` is relative to the working directory.
**Fix:** look there, or start the process from the intended directory.

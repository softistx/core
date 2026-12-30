# @softistx/shared-mongo documentation

| Page | Read it when |
| --- | --- |
| [CRUD, audit and integrity](guide/crud.md) | you write a service over a model |
| [Plugins and pagination](guide/plugins.md) | you build a schema or page through it |
| [REST helpers and validators](guide/helpers.md) | you build queries from request parameters or validate fields |
| [GraphQL filters](guide/filters.md) (`./filters`) | your input is a structured filter |
| [Migrations](guide/migrations.md) | you change data or indexes between releases |
| [Troubleshooting](troubleshooting.md) | you have an error message in front of you |

Take `mongoose` symbols from `@softistx/shared-mongo`, not from `mongoose`, so
that one copy of the model registry is used. Transactions and change streams
need a MongoDB replica set. Importing the root opens the audit change stream.

# Reading the caller: gateway trust

## A caller is never read from what the client writes alone

`useAuth()` and `extractJwtPlugin()` read the caller from the GraphQL
request's `extensions` — the body, which the client writes. Up to
`@softistx/shared-graphql` 2.x they did so unconditionally, and a client that
reached a subgraph directly could name itself anyone. Since 3.0 they read it
only for a request `trustedGateway` vouches for (`gatewaySecret`: a shared
secret, constant-time, 16 characters at least), and throw at construction
without one. Do not add a default that trusts the body, nor a
`trustedGateway` that always answers `true`: the specs send forged
`extensions` to a Yoga server through `yoga.fetch` and to an `ApolloServer`
through `executeOperation` (with a hand-built `HeaderMap`) to hold this.

`@softistx/shared-hono` had the same flaw in headers: `currentUser()` built the
caller from the `X-User-*` headers of any request, and `oryAuth()` did too
whenever `NODE_ENV` was `test`. Since 4.0 `currentUser()` takes the same
`trustedGateway` and throws without one; `oryAuth(ory, { trustedGateway })`
reads a route spec's mock headers only with it **and** under `NODE_ENV=test`;
`principalFromMockHeaders` needs it. A request without the proof is ignored,
not refused, as in shared-graphql. The specs send forged headers through
`app.request` — with no secret, a wrong one and a prefix of it — and assert
that `secured()` answers 401. The `X-User-*` reader itself
(`principalFromUserHeaders` in `middlewares/gateway-trust.ts`) is not
exported, so no caller can reach it without passing the trust first.

**One definition, in `@softistx/security/gateway`.** `gatewaySecret`,
`GATEWAY_SECRET_HEADER`, `requireGatewayTrust`, `assertGatewaySecret` and the
`GatewayTrust` types live there. Both packages re-export `gatewaySecret`,
`GATEWAY_SECRET_HEADER` and the types — `security` sits below both in
the layering, so the dependency points the right way, and the subpath imports
nothing. Each package also exports a `requireGatewayTrust(options, caller)`
of its own — security's name with a different signature, on purpose: it is
the one a middleware author calls — which words the error for its own source
(`the request's extensions`, `the X-User-* headers`) and its own alternative
(`useOryAuth(ory)`, `oryAuth(ory)`).
Change the proof there, never in one package.

# `compose-a-stack` in nxgt-docker

nxgt-docker is the platform layer: ~45 compose files under one directory per
service — postgres, mariadb, mongo, redis, minio, mailpit, kafka, rabbitmq,
jenkins, keycloak, traefik, the AI services, the monitoring stack. It owns two
things nothing else may own.

**It creates the `proxy` network.** `traefik/docker-compose.yaml` is the only
file with an `ipam` block for it; everywhere else, in this repo and in every
other, `proxy` is `external: true`. It is also where the entrypoints, the TLS
switch and the dashboard live, so traefik must be up before any other stack is
reachable by hostname.

**It is the registry of record for what is pinned.** Two entries, and the
register is the comment above each:

| service | address | why |
| --- | --- | --- |
| traefik | `${PROXY_NET_PREFIX:-172.22.0}.2` | named by the mail listeners' PROXY-protocol trusted list |
| cloudflared | `${PROXY_NET_PREFIX:-172.22.0}.3` | named by traefik's `websecure` forwarded-headers list and the admin UI's `TRUSTED_PROXIES` |

Stalwart's `.5` is gone (nothing ever sent a PROXY header from it). Do not
trust a `PROXY_NET_PREFIX` default here (`172.22.0` on the laptop, `172.20.0` on
the VPS): a `subnet:` for a network that already exists is ignored with a
warning only. Read `docker network inspect proxy`.

## Public HTTP is a Cloudflare Tunnel (since 2026-11-11)

`cloudflared/` runs the tunnel, pinned at `<prefix>.3` on `proxy`, image pinned
to a release tag. **`443` is no longer published**: cloudflared is the only
client of traefik's `websecure`.

- **Published ports**: `80` (bumail's ACME HTTP-01) and the mail ports
  `25`/`465`/`587`/`993`. `mail.` stays DNS-only; everything else is proxied.
- **Traefik trusts only cloudflared's `/32`** for forwarded headers on
  `websecure` (the Cloudflare ranges are gone). An app then sees
  `X-Forwarded-For: client, cloudflared`.
- **One wildcard route**, `*.softistx.com` to `https://traefik:443` (TLS
  verified against the wildcard certificate's name). A new app needs **no DNS
  record**, only its Traefik router.
- **Apps trust the docker range** (`TRUSTED_PROXIES=172.16.0.0/12`), or the
  traefik and cloudflared `/32` addresses, never the `cloudflare` keyword (a
  visitor egressing from Cloudflare, e.g. WARP, could forge). An alxia API
  refuses a hop count in `TRUSTED_PROXIES` (it stops at startup); a hop count
  of 2, never more, only where the app's code passes a number to `trustProxy`.
  Never use `CF-Connecting-IP` or `X-Real-Ip` (the latter is cloudflared's
  address).
- **Token and prefix**: `cloudflared/.env` (mode 600, not in git) holds
  `CLOUDFLARE_TUNNEL_TOKEN` and `PROXY_NET_PREFIX`; without the prefix the
  compose default pins the wrong address. A token that was ever in git history
  is rotated, not reused.
- **Dev tunnels**: `bun scripts/dev-tunnel.ts add <app> --port <n>` exposes a
  local app on `<app>-mac` or `<app>-dp7670` (`.softistx.com`) behind a
  Cloudflare Access application, through the machine's own cloudflared and local
  Traefik. Leave `TRUSTED_PROXIES` unset in dev. `frp/` is deprecated.

## The state of this repo

- **No bind points outside its own project directory.** Every host volume moved
  to `./data/` on 2026-09-20, `DATA_DIR` is gone, and `data/` is gitignored. The
  exceptions are written down in `AGENTS.md`: the docker socket, `/etc/localtime`,
  `/etc/ssl`, `/etc/letsencrypt`, `/run/mysqld`, and jenkins' deliberately shared
  `~/.bun`, `~/.gradle`, `~/.m2`.
- **The 27 `.env` files are untracked**, each with a tracked `.env.example`
  carrying placeholders. The values on disk were not changed, so nothing needed
  reconfiguring. The secrets are still in the git history and are listed in
  `AGENTS.md` as needing rotation; the old Cloudflare Tunnel token is replaced
  by a new tunnel's, and `frp/` is deprecated.
- **The dashboard basicauth is `${TRAEFIK_DASHBOARD_USERS}`**, not a literal. The
  `$$apr1$$…` doubling that a label needs disappears when the hash moves into
  `.env`: compose interpolates that file, the label is no longer the place the
  escaping happens.
- `TRAEFIK_ENABLE` gates whether a container gets picked up at all, and it comes
  from the shell profile — which this machine's still sets to `false`. **This is
  the one repository where that variable is still defensible**, because many of
  its services really are optional on the ingress and some are reached by port.
  It is not defensible in a stack that publishes nothing: `nxgt-ory`,
  the two consumer repositories all replaced it with a literal
  `traefik.enable=true` on 2026-09-21, after it labelled containers out of
  traefik on a plain `up -d`. See skill §9. If a service here must always be
  routed, say `true` outright rather than inheriting a machine-wide switch.

## Ports here, after 2026-09-20

Nothing publishes for convenience, in development either. What is published is
what the port IS: traefik's `:80` (not `:443`, see the tunnel section) and its
mail entrypoints, adguard's DNS and DHCP, the `dms` listeners. Eleven `docker-compose.dev.yaml`
files whose only job was publishing an HTTP console were deleted — a console needs
a router, and `mailpit.${HOST}`, `minio.${HOST}`, `rabbitmq.${HOST}`,
`grafana.${HOST}`, `keycloak.${HOST}`, `pgadmin.${HOST}` are those routers.

Seven files remain and are **transitional**, one TCP port each: postgres `5432`,
mariadb `3306`, mongo `27017`/`27018`, redis `6379`, mailpit SMTP `1025`, minio S3
`9000`, rabbitmq AMQP `5672`. They exist only because the consumer monorepo and
`nxgt-federation` still run dev servers on the host that dial them. Deleting them
is the last step of converting those two repos — not a separate decision.

## Two things `.env` taught here, the hard way

- **`git rm` is not `git rm --cached`.** The commit that untracked the twenty-six
  `.env` files deleted them from disk as well, and said in its message that it had
  not. Containers recreated in the following hours came up without them. They were
  restored from the commit before; the two keys introduced *by* that commit could
  not be, and one had to be read back from a running container's own label.
- **Compose gives the shell precedence over `.env`, and this machine's real
  credentials are in `~/.bashrc`** — postgres, mariadb, minio, rabbitmq, S3, and
  the three `TRAEFIK_*`. So `docker compose up -d` does different things in
  different shells: from the owner's terminal it keeps what is running, from an
  agent's session or a CI job it would rotate those credentials silently. Recreate
  a service from the shell that owns the values, and never assume a `.env` you can
  read is the value in effect. A stale export is the same trap in reverse: a
  session started before a profile changed carries the old value into every
  container it creates — which is exactly how a `traefik.enable=false` got baked
  into four freshly created containers, twice.

## When you add a service here

Container name and hostname, no port, no address, `./data/<service>` for state,
`.env` + `.env.example`, and `traefik.enable=false` for anything that has no
business having a route (every database does). This repo predates
`STACK_PREFIX` and does not use it: these are the machine's single shared
instances, one per service by definition. A stack that wants its own copy
declares it in its own compose (skill §5), it does not add a second one here.

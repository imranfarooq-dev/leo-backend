# Deployment

This document describes how the `leo-backend` image is built, how the services
talk to each other, and how a release reaches the server.

## Architecture

The stack is two services defined in `docker-compose.yml`:

| Service | Image | Purpose | Published port |
| --- | --- | --- | --- |
| `api` | `ghcr.io/imranfarooq-dev/leo-backend:latest` (built from `Dockerfile`) | NestJS HTTP API | `${PORT:-4000}` → `4000` |
| `redis` | `redis:7-alpine` | Bull job queues (`@nestjs/bull`) | none |

The NestJS port is read from `PORT` (defaulting to `4000` in code and in the
image), and `redis` is reached by the `REDISHOST` / `REDISPORT` environment
variables, which compose sets to the `redis` service name and `6379`.

### Image

`Dockerfile` is a two-stage build on `node:20-bookworm-slim`:

- **builder** installs the native toolchain `canvas` needs, runs `npm ci`
  (`sharp` and `canvas` resolve prebuilt binaries — no libvips is compiled from
  source), compiles with `npx nest build`, copies the bundled fonts into
  `dist/assets`, then prunes dev dependencies.
- **production** installs only the runtime shared libraries, copies the build
  output and pruned `node_modules`, drops to the non-root `node` user, exposes
  `4000`, and defines a `HEALTHCHECK` that probes `/health`. `tini` is the init
  process so signals reach Node and `app.enableShutdownHooks()` can drain
  cleanly.

The build runs `npx nest build` directly rather than `npm run build`, because the
`build` script also runs `sentry:sourcemaps`, which requires `SENTRY_AUTH_TOKEN`
and would fail the image build without that secret.

## Networking and internal communication

Two Docker networks isolate traffic:

- **`backend`** — `internal: true`. Both `api` and `redis` join it. Because it is
  internal it has no route to the outside world, and `redis` is attached to
  **only** this network, so Redis is reachable solely by the `api` container,
  by the service name `redis`, and is never exposed to the host or the internet.
- **`edge`** — a normal bridge network that only `api` joins. It provides the
  published `4000` port and the outbound egress the API needs to reach its
  external dependencies (Supabase, OpenAI, Clerk, Stripe, Sentry, Gotenberg).

`redis` publishes no ports. Only `api` is reachable from the host.

`api` waits for `redis` via `depends_on: { redis: { condition: service_healthy } }`,
and each service declares a healthcheck so `up -d` reports real readiness.

## Pipelines

- **`.github/workflows/ci.yml`** (unchanged) — lint, test and build on every push
  and pull request to `main`.
- **`.github/workflows/docker-publish.yml`** — on push to `main` and on `v*` tags,
  builds the image and pushes `:latest` and `:<sha>` to
  `ghcr.io/imranfarooq-dev/leo-backend`, using the GitHub Actions cache.
- **`.github/workflows/deploy.yml`** — on push to `main` (and manual dispatch),
  runs on a **self-hosted runner** on the deploy machine: it logs in to GHCR,
  then `docker compose pull && docker compose up -d`, and prunes dangling images.
  See `RUNNER-SETUP.md` to register the runner. Until a runner exists the job
  simply queues; it never fails.

## Required secrets and configuration

| Where | Name | Needed |
| --- | --- | --- |
| GitHub Actions | `GITHUB_TOKEN` | Provided automatically. `docker-publish` uses it with `packages: write`; `deploy` uses it with `packages: read`. No manual value. |
| Deploy host | `.env` | A local, git-ignored file with the real application secrets. Copy `.env.example` and fill it in. |
| Deploy host | Docker Desktop running + a registered self-hosted runner | See `RUNNER-SETUP.md`. |

No SSH or server-host secrets are used — deployment runs on a runner that already
lives on the target machine.

The application secrets expected in `.env` are listed in `.env.example`
(Clerk, OpenAI, Supabase, Stripe, Gotenberg, Sentry and the Redis connection
values). `NODE_ENV`, `PORT`, `REDISHOST` and `REDISPORT` are set by compose and
do not need to be in `.env`.

## Commands

```bash
make build      # build the production image locally
make up         # start api + redis and wait for the api healthcheck
make health     # probe http://localhost:4000/health
make logs       # follow the api logs
make ps         # show stack status
make down       # stop and remove the stack
make config     # validate the compose file
make publish    # build and push the image to GHCR (manual)
```

Equivalent raw commands:

```bash
docker compose pull
docker compose up -d
docker compose ps
docker compose down
```

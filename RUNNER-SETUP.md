# Self-Hosted Runner Setup (macOS)

The `deploy` workflow (`.github/workflows/deploy.yml`) runs on a **self-hosted
runner** that lives on the machine you want to deploy to — your Mac. GitHub's
hosted runners cannot reach your Mac, so deployment runs on a runner you register
yourself.

Until the runner exists, `deploy` jobs simply queue and wait (and newer pushes
cancel older queued runs via the workflow's `concurrency` setting). A queued or
cancelled job is never a failed (red) run.

## Prerequisites

- **Docker Desktop must be installed and running** on the Mac. The deploy job
  calls `docker compose pull` / `docker compose up -d`, so the Docker daemon has
  to be up whenever a deploy runs.
- A `.env` file in the deploy directory (copy `.env.example` and fill in the real
  secrets). This file is git-ignored and never committed.
- The repository checked out on the Mac is where the runner executes, so the
  `docker-compose.yml` from this repo is used as-is.

## Register the runner

1. In GitHub, open **the repository → Settings → Actions → Runners → New
   self-hosted runner**, and choose **macOS** as the operating system.
2. GitHub shows a download snippet and a registration **token** (yours to
   generate; it is short-lived). Follow the download/extract steps shown there,
   then configure the runner against this repository:

   ```bash
   ./config.sh \
     --url https://github.com/imranfarooq-dev/leo-backend \
     --token <THEIR_TOKEN> \
     --labels self-hosted
   ```

   The workflow targets `runs-on: [self-hosted]`, so the `self-hosted` label must
   be present (it is applied by default; it is listed here to be explicit).

## Run the runner

Run it in the foreground for a quick test:

```bash
./run.sh
```

Or install it as a background service so it survives logout and restarts:

```bash
./svc.sh install
./svc.sh start
```

Check service status with `./svc.sh status`; stop it with `./svc.sh stop`.

## How a deploy flows

1. A push to `main` (or a manual **Run workflow**) triggers `deploy`.
2. The runner checks out the repo, logs in to GHCR with the built-in
   `GITHUB_TOKEN`, then runs `docker compose pull` and `docker compose up -d`.
3. `docker image prune -f` removes the now-dangling previous image.

The image pulled is `ghcr.io/imranfarooq-dev/leo-backend:latest`, published by the
`docker-publish` workflow on the same push.

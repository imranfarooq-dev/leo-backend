#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  echo "No .env found; copying .env.example to .env"
  cp .env.example .env
fi

echo "Starting stack"
docker compose up -d --build

echo "Waiting for the api service to become healthy"
for _ in $(seq 1 30); do
  status="$(docker compose ps --format '{{.Health}}' api 2>/dev/null || true)"
  if [ "$status" = "healthy" ]; then
    echo "api is healthy"
    docker compose ps
    exit 0
  fi
  sleep 5
done

echo "api did not become healthy in time" >&2
docker compose ps
docker compose logs --tail 50 api >&2
exit 1

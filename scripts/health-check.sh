#!/usr/bin/env bash
set -euo pipefail

PORT="${1:-4000}"
URL="http://127.0.0.1:${PORT}/health"

echo "Probing ${URL}"
code="$(curl -fsS -o /dev/null -w '%{http_code}' "$URL")"

if [ "$code" = "200" ]; then
  echo "OK ${code}"
  exit 0
fi

echo "Unhealthy: HTTP ${code}" >&2
exit 1

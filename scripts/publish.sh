#!/usr/bin/env bash
set -euo pipefail

IMAGE="${1:-ghcr.io/imranfarooq-dev/leo-backend}"
TAG="${2:-latest}"

cd "$(dirname "$0")/.."

echo "Building and pushing ${IMAGE}:${TAG}"
docker build -t "${IMAGE}:${TAG}" .
docker push "${IMAGE}:${TAG}"
echo "Pushed ${IMAGE}:${TAG}"

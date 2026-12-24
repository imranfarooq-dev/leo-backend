IMAGE ?= ghcr.io/imranfarooq-dev/leo-backend
TAG ?= latest
PORT ?= 4000

.PHONY: help build up down restart logs ps health publish config shell

help:
	@echo "Targets:"
	@echo "  build    Build the production image locally"
	@echo "  up       Start api + redis (build if needed) and wait for health"
	@echo "  down     Stop and remove the stack"
	@echo "  restart  Recreate the api service"
	@echo "  logs     Follow api logs"
	@echo "  ps       Show stack status"
	@echo "  health   Probe the /health endpoint"
	@echo "  config   Validate the compose file"
	@echo "  shell    Open a shell in the running api container"
	@echo "  publish  Build and push $(IMAGE):$(TAG) to GHCR"

build:
	./scripts/build.sh $(IMAGE) $(TAG)

up:
	./scripts/up.sh

down:
	./scripts/down.sh

restart:
	docker compose up -d --no-deps --build api

logs:
	docker compose logs -f api

ps:
	docker compose ps

health:
	./scripts/health-check.sh $(PORT)

config:
	docker compose config

shell:
	docker compose exec api sh

publish:
	./scripts/publish.sh $(IMAGE) $(TAG)

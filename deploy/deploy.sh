#!/usr/bin/env bash
# Runs on EC2. Pulls a tagged release, migrates the database, then swaps the app.
#   sudo bash /opt/hrcraft/deploy.sh <image-tag>
# To roll back, run it again with the previous tag. See docs/DEPLOY-AWS.md for database caveats.
set -euo pipefail
cd /opt/hrcraft

TAG="${1:?Usage: deploy.sh <image-tag>}"

read_env() { grep -E "^$1=" .env | head -1 | cut -d= -f2- | tr -d '"'; }
set_env() {
  if grep -qE "^$1=" .env; then sed -i "s|^$1=.*|$1=$2|" .env; else echo "$1=$2" >> .env; fi
}

REGISTRY="$(read_env ECR_REGISTRY)"
aws ecr get-login-password --region "$(read_env AWS_REGION)" | docker login --username AWS --password-stdin "$REGISTRY"

# Compose reads .env by itself, so plain `docker compose` commands keep working on the server later.
set_env APP_IMAGE "$REGISTRY/hrcraft:$TAG"
set_env MIGRATOR_IMAGE "$REGISTRY/hrcraft-migrator:$TAG"

docker compose pull app migrate
docker compose run --rm migrate
docker compose up -d --remove-orphans

# Wait for the new version to report healthy. A failed start should fail the deploy loudly.
for attempt in $(seq 1 30); do
  if curl -fsS -m 3 http://127.0.0.1:3000/api/health >/dev/null; then
    echo "Healthy: $TAG"
    docker image prune -f >/dev/null
    exit 0
  fi
  sleep 3
done

echo "The app did not become healthy. Recent logs:" >&2
docker compose logs --tail 80 app >&2
exit 1

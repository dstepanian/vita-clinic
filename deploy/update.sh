#!/usr/bin/env bash
# One-command update for the server. Run from the project directory:
#   ./deploy/update.sh
set -euo pipefail

cd "$(dirname "$0")/.."

echo "── Backing up database before update…"
ts=$(date +%F-%H%M)
mkdir -p backups
cp prisma/vita-clinic.db "backups/pre-deploy-$ts.db"

echo "── Pulling latest code…"
git pull --ff-only

echo "── Rebuilding and restarting container…"
docker compose up -d --build

echo "── Waiting for the app…"
sleep 8
if curl -sf -o /dev/null http://127.0.0.1:3300/login; then
  echo "✅ Deploy OK — vita.zromek.de is serving the new version."
else
  echo "❌ App is not responding — check: docker compose logs --tail 50 app"
  exit 1
fi

echo "── Cleaning old images…"
docker image prune -f >/dev/null

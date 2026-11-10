#!/bin/sh
set -e

cd /app/backend

# uploads/ is a volume: (re)sync the banners shipped with the image into it.
mkdir -p uploads/tournament-assets
cp -u /app/uploads-seed/tournament-assets/* uploads/tournament-assets/

# Set RUN_MIGRATIONS=false to start without touching the schema.
if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
  echo "Running database migrations..."
  npx prisma migrate deploy
fi

nginx
exec node dist/server.js

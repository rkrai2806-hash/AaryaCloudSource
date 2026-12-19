#!/bin/bash
set -euo pipefail

cd /var/www/staging.aaryacloud.com/AaryaCloudSource
git fetch origin main
git merge --ff-only origin/main

if [ ! -f ssl/cert.pem ] || [ ! -f ssl/key.pem ]; then
    echo "SSL certificate or key missing in ssl/; see NGINX_SETUP.md" >&2
    exit 1
fi

docker compose up -d --build
docker compose restart nginx
docker compose ps

for attempt in $(seq 1 30); do
    if curl -fsS http://localhost:4000/api/v1/health; then
        echo
        echo "API is healthy."
        exit 0
    fi
    sleep 3
done

echo "API health check failed. Inspect docker compose logs api." >&2
exit 1

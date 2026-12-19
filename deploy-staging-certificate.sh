#!/bin/sh
set -eu

if [ "${RENEWED_LINEAGE:-}" != "/etc/letsencrypt/live/staging.aaryacloud.com" ]; then
    exit 0
fi

cd /var/www/staging.aaryacloud.com/AaryaCloudSource
install -m 644 "$RENEWED_LINEAGE/fullchain.pem" ssl/cert.pem
install -m 600 "$RENEWED_LINEAGE/privkey.pem" ssl/key.pem
docker compose exec -T nginx nginx -t
docker compose exec -T nginx nginx -s reload

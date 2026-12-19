# Staging Nginx setup

Docker Compose runs Nginx, the Next.js frontend, the API, and PostgreSQL.
Nginx routes `/api/` to the API and other application paths to the frontend.
The frontend is built with `/api/v1` as its same-origin API URL.

Set `ACCESS_TOKEN_SECRET`, `CORS_ORIGINS` (including
`https://staging.aaryacloud.com`), and
`WEB_APP_URL=https://staging.aaryacloud.com` in the deployment environment.
Start or update the stack with `docker compose up -d --build`, then restart
Nginx to refresh its upstream addresses: `docker compose restart nginx`.
Never use `docker compose down -v` for deployment: it removes the database and
upload volumes.

## TLS and renewal

Nginx reads `ssl/cert.pem` and `ssl/key.pem`. Use a trusted certificate
and private key, not the self-signed development certificate. The staging
VPS uses Certbot with the repository's `certbot-webroot` directory mounted
at `/var/www/certbot` in Nginx. Configure Certbot's webroot authenticator
for that host directory. From the deployment checkout, configure the existing
staging certificate and install the deploy hook:

```sh
install -m 755 deploy-staging-certificate.sh /etc/letsencrypt/renewal-hooks/deploy/aaryacloud-staging
certbot reconfigure --cert-name staging.aaryacloud.com --webroot \
  -w "$PWD/certbot-webroot" --installer none -n
```

The hook copies the renewed full chain and key into `ssl/` and reloads Nginx.
Ensure the Certbot renewal timer is enabled and verify renewal with
`certbot renew --cert-name staging.aaryacloud.com --dry-run --run-deploy-hooks`.

Verify the public site and API without bypassing certificate checks:

```sh
curl -fI https://staging.aaryacloud.com/
curl -f https://staging.aaryacloud.com/api/v1/health
```

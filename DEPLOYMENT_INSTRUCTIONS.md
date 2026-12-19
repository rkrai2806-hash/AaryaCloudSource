# Staging deployment

From the deployment checkout on the VPS, update the code and run
`bash MANUAL_DEPLOYMENT.sh`. The script rebuilds the services, preserves the
database and upload volumes, restarts Nginx, and checks API health. It stops
if the checkout cannot be fast-forwarded or the certificate is missing.

Set `ACCESS_TOKEN_SECRET`, `CORS_ORIGINS`, and `WEB_APP_URL` in the
deployment environment first. See [NGINX_SETUP.md](./NGINX_SETUP.md) for
the frontend proxy, trusted certificate, and renewal configuration.

Verify the public endpoints without disabling certificate validation:

```sh
curl -fI https://staging.aaryacloud.com/
curl -f https://staging.aaryacloud.com/api/v1/health
```

For failures, inspect `docker compose ps` and
`docker compose logs --tail=100 api web nginx`. Do not run
`docker compose down -v`: it deletes persistent database and upload data.

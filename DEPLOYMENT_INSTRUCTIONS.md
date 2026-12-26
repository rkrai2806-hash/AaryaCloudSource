# Staging deployment

**Staging deployment is disabled in this checkout.** Do not run
`MANUAL_DEPLOYMENT.sh`: the current Nginx container also serves another
production site. Restarting it or changing its configuration can affect that
site.

The existing staging PostgreSQL data is in the `aaryacloudsource_postgres_data`
Docker volume, and uploads are in `aaryacloudsource_upload_data`. Preserve
these volumes and the existing database credentials. Creating a new volume
would not migrate the existing data.

Before enabling deployment, establish and verify a staging-only ingress
approach, a backup and tested data migration or retention plan, trusted SSH
host verification, and the staging environment secrets. Do not select or
restart a container merely because it publishes port 443.

Verify the public endpoints without disabling certificate validation:

```sh
curl -fI https://staging.aaryacloud.com/
curl -f https://staging.aaryacloud.com/api/v1/health
```

Do not run `docker compose down -v`: it deletes persistent database and
upload data.

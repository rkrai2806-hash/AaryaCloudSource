# 🌐 Nginx Reverse Proxy Setup

## What Changed

Added nginx reverse proxy to `docker-compose.yml` to handle web traffic on ports 80/443.

**New Files:**
- `nginx.conf` - Nginx configuration file
- `generate-ssl.sh` - Script to generate self-signed SSL certificates

**Modified Files:**
- `docker-compose.yml` - Added nginx service

## How It Works

```
User Browser (staging.aaryacloud.com)
    ↓
Nginx (ports 80/443)
    ↓
Node.js API (port 4000, internal)
    ↓
PostgreSQL (port 5432, internal)
```

## Setup on VPS

### 1. SSH into VPS
```bash
ssh root@189.72.188.201
cd /var/www/staging.aaryacloud.com/AaryaCloudSource
```

### 2. Generate SSL Certificates
```bash
bash generate-ssl.sh
```

This creates:
- `ssl/cert.pem` - Self-signed certificate
- `ssl/key.pem` - Private key

### 3. Restart Docker Compose
```bash
docker compose down
docker compose up -d
```

### 4. Verify All Services
```bash
docker compose ps

# Should show:
# - postgres    (healthy)
# - api         (running)
# - nginx       (running)
```

### 5. Test Access
```bash
# Test on VPS
curl -k https://localhost/api/v1/health

# From your machine
curl -k https://189.72.188.201/api/v1/health
# or
curl -k https://staging.aaryacloud.com/api/v1/health
```

(Use `-k` flag to ignore self-signed certificate warning)

## DNS Setup

Make sure your domain `staging.aaryacloud.com` points to `189.72.188.201`:

```bash
dig staging.aaryacloud.com
# Should show: 189.72.188.201
```

## Nginx Routes

| URL | Destination | Purpose |
|-----|-------------|---------|
| `/api/v1/health` | API | Health check |
| `/api/*` | API | All API routes |
| `/data/uploads/*` | Filesystem | Static uploads |
| `/` | API | Root route |

## SSL Certificates

**Current Setup:** Self-signed certificates (for development/testing)

**For Production:** Get real SSL from Let's Encrypt:
```bash
# Using certbot
certbot certonly --webroot -w /var/www/certbot \
  -d staging.aaryacloud.com
```

Then update `nginx.conf`:
```nginx
ssl_certificate /path/to/live/staging.aaryacloud.com/fullchain.pem;
ssl_certificate_key /path/to/live/staging.aaryacloud.com/privkey.pem;
```

## Troubleshooting

### Nginx not starting
```bash
# Check logs
docker compose logs nginx

# Validate nginx config
docker compose exec nginx nginx -t
```

### Certificate errors
```bash
# Regenerate certificates
bash generate-ssl.sh
docker compose restart nginx
```

### Cannot access domain
1. Check DNS: `dig staging.aaryacloud.com`
2. Check ports: `netstat -tulpn | grep -E ':80|:443'`
3. Check firewall: Ports 80 and 443 must be open
4. Check nginx: `docker compose logs nginx`

## Next Steps

1. ✅ GitHub Actions will auto-deploy this change
2. ✅ Nginx will start alongside API and Database
3. ✅ Requests to domain will be routed to API
4. ✅ Update DNS if not already pointing to VPS

---

**Domain:** https://staging.aaryacloud.com  
**API Endpoint:** https://staging.aaryacloud.com/api/v1/health  
**Status:** Ready for setup on VPS

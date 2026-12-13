# 🚀 Manual Deployment Instructions

## ⚠️ Current Status

**Problem:** GitHub Actions SSH connection timing out  
**Root Cause:** The latest Nginx configuration hasn't been deployed to the VPS  
**Result:** `staging.aaryacloud.com` shows "Site Unavailable"

---

## ✅ Quick Fix (5 minutes)

### 1. SSH into the VPS

```bash
ssh root@189.72.188.201
```

**Note:** Use your SSH private key or password to connect.

---

### 2. Run the deployment script

Once connected to the VPS, run:

```bash
cd /var/www/staging.aaryacloud.com/AaryaCloudSource
bash MANUAL_DEPLOYMENT.sh
```

This script will:
- ✅ Pull latest code with Nginx configuration
- ✅ Generate SSL certificates  
- ✅ Stop old Docker containers
- ✅ Start Docker with Nginx service
- ✅ Run database migrations
- ✅ Verify everything is working

---

## 📋 What It Does Step-by-Step

```
Step 1: Navigate to deployment directory
Step 2: Pull latest code from GitHub (includes nginx.conf)
Step 3: Verify Nginx configuration files exist
Step 4: Generate SSL certificates (self-signed)
Step 5: Stop old Docker containers  
Step 6: Start Docker Compose with Nginx
Step 7: Display container status
Step 8: Run database migrations (Prisma)
Step 9: Run health checks
Step 10: Show deployment summary
```

---

## 🔍 Manual Steps (if script fails)

If you prefer to run commands manually:

```bash
# 1. Navigate to project
cd /var/www/staging.aaryacloud.com/AaryaCloudSource

# 2. Update code from GitHub
git fetch origin main
git reset --hard origin/main

# 3. Generate SSL certificates
bash generate-ssl.sh

# 4. Stop old containers
docker compose down -v

# 5. Start services with Nginx
docker compose up -d

# 6. Wait for services to initialize
sleep 10

# 7. Run migrations
docker compose exec -T api npx prisma migrate deploy

# 8. Check status
docker compose ps

# 9. Test API
curl http://localhost:4000/api/v1/health

# 10. Test Nginx (HTTP redirects to HTTPS)
curl -I http://localhost/

# 11. Test Nginx HTTPS (self-signed certificate)
curl -k -I https://localhost/
```

---

## ✨ What You'll Get After Deployment

| Service | URL | Status |
|---------|-----|--------|
| **HTTP** | http://staging.aaryacloud.com | Redirects to HTTPS ↓ |
| **HTTPS** | https://staging.aaryacloud.com | ✅ Working |
| **API** | https://staging.aaryacloud.com/api/v1/health | ✅ JSON response |
| **Static Files** | https://staging.aaryacloud.com/uploads/* | ✅ Served by Nginx |

---

## 🧪 Testing After Deployment

```bash
# Test from local machine

# 1. Check if site is accessible
curl -k https://staging.aaryacloud.com

# 2. Check API health
curl -k https://staging.aaryacloud.com/api/v1/health

# 3. Verify HTTPS redirect from HTTP
curl -I http://staging.aaryacloud.com
# Should show: 301 Moved Permanently → https://staging.aaryacloud.com

# 4. Check SSL certificate (self-signed)
openssl s_client -connect staging.aaryacloud.com:443
```

---

## 🐛 Troubleshooting

### "Connection refused" on 80/443
```bash
# Check if Nginx is running
docker compose ps | grep nginx

# If not running, start it
docker compose up -d nginx

# Check Nginx logs
docker compose logs nginx
```

### "Service temporarily unavailable"
```bash
# Services might be initializing, wait 15 seconds
sleep 15
curl -k https://staging.aaryacloud.com/api/v1/health

# If still failing, check API logs
docker compose logs api
```

### Database connection error
```bash
# Verify PostgreSQL is running
docker compose ps | grep postgres

# Run migrations again
docker compose exec -T api npx prisma migrate deploy

# Check database logs
docker compose logs postgres
```

### SSL certificate issues
```bash
# Regenerate SSL certificates
bash generate-ssl.sh

# Restart Nginx
docker compose restart nginx

# Verify certificate
openssl x509 -in nginx_certs/server.crt -text -noout
```

---

## 📂 Files Deployed

The script pulls these new files from GitHub:

```
docker-compose.yml          ← Updated with nginx service
nginx.conf                  ← Reverse proxy configuration  
generate-ssl.sh             ← SSL certificate generation
NGINX_SETUP.md              ← Detailed nginx documentation
```

---

## 🔄 Deployment Flow

```
Your Browser
    ↓ (staging.aaryacloud.com)
    ↓
189.72.188.201:443 (HTTPS)
    ↓
Nginx Container (Reverse Proxy)
    ↓
Node.js API (localhost:4000)
    ↓
PostgreSQL Database (port 5432)
```

---

## ✅ Success Checklist

After running the script, verify:

- [ ] No errors in deployment output
- [ ] `docker compose ps` shows all 4 containers (nginx, api, postgres, pgadmin)
- [ ] All containers status is "Up"
- [ ] `curl -k https://staging.aaryacloud.com/api/v1/health` returns JSON
- [ ] Browser shows site at https://staging.aaryacloud.com (HTTPS)
- [ ] No SSL certificate warnings (use `curl -k` to skip cert validation)

---

## 📞 Support

If the script fails:

1. Check the log file: `tail -50 deployment.log`
2. Run individual commands manually to identify the issue
3. Check Docker logs: `docker compose logs`
4. Verify SSH connection is stable (no timeouts)

---

## 🎯 Expected Timeline

| Step | Time |
|------|------|
| SSH Connection | < 5 seconds |
| Git Pull | 10-30 seconds |
| SSL Generation | 5 seconds |
| Docker Compose Up | 10-15 seconds |
| Database Migrations | 5-10 seconds |
| Health Checks | 5 seconds |
| **Total** | **~1-2 minutes** |

After that, `staging.aaryacloud.com` should be accessible! 🚀

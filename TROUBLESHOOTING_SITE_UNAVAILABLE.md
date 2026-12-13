# 🔴 "Site is unavailable" Troubleshooting Guide

## Problem
When accessing `staging.aaryacloud.com`, you see:
```
Site is unavailable
Refresh the page in a moment.
```

## Root Cause
GitHub Actions failed to deploy the Nginx configuration due to SSH timeout. The website needs a web server (Nginx) listening on ports 80/443 to handle incoming requests.

---

## ✅ Solution (Quick Fix)

### Option 1: Automated Deployment (Recommended)

SSH to VPS and run:
```bash
cd /var/www/staging.aaryacloud.com/AaryaCloudSource
bash MANUAL_DEPLOYMENT.sh
```

**Time:** 1-2 minutes  
**Result:** Fully automated deployment

---

### Option 2: Manual Steps

SSH to VPS and run these commands:

```bash
# Navigate to project
cd /var/www/staging.aaryacloud.com/AaryaCloudSource

# Update code
git fetch origin main
git reset --hard origin/main

# Generate SSL certificates
bash generate-ssl.sh

# Stop old containers
docker compose down -v

# Start services
docker compose up -d

# Wait for services
sleep 10

# Run migrations
docker compose exec -T api npx prisma migrate deploy

# Check status
docker compose ps
```

---

## 🔍 Verification

### 1. Check if Nginx is running
```bash
docker compose ps | grep nginx
```

**Expected output:**
```
nginx            nginx:latest          Up (healthy)
```

### 2. Test HTTP (should redirect to HTTPS)
```bash
curl -I http://localhost/
```

**Expected output:**
```
HTTP/1.1 301 Moved Permanently
Location: https://localhost/
```

### 3. Test HTTPS (self-signed certificate)
```bash
curl -k -I https://localhost/
```

**Expected output:**
```
HTTP/1.1 200 OK
Server: nginx/1.27.0
```

### 4. Test API
```bash
curl -k https://localhost/api/v1/health
```

**Expected output:** JSON response with API status

### 5. Test from browser or remote
```bash
# From your local machine
curl -k https://staging.aaryacloud.com/api/v1/health
```

---

## 🐛 Common Issues & Fixes

### Issue 1: "Connection refused" on ports 80/443

**Symptoms:**
```
curl: (7) Failed to connect to localhost port 443: Connection refused
```

**Fix:**
```bash
# Check container status
docker compose ps

# If Nginx not running:
docker compose up -d nginx

# Check Nginx logs
docker compose logs nginx
```

---

### Issue 2: "Service temporarily unavailable" 

**Symptoms:**
```
curl: (7) Service Unavailable
```

**Fix:**
Services are initializing. Wait and retry:
```bash
sleep 15
curl -k https://staging.aaryacloud.com/api/v1/health
```

---

### Issue 3: Database connection error

**Symptoms:**
```
error while interpolating services.api.environment.ACCESS_TOKEN_SECRET
```

**Fix:**
Verify `.env` file has secrets:
```bash
# Check .env exists
cat .env | grep ACCESS_TOKEN

# Run migrations
docker compose exec -T api npx prisma migrate deploy
```

---

### Issue 4: SSL certificate errors

**Symptoms:**
```
curl: (60) SSL certificate problem: self signed certificate
```

**Fix:**
This is normal. Use `-k` flag to skip verification:
```bash
curl -k https://staging.aaryacloud.com
```

Or regenerate certificates:
```bash
bash generate-ssl.sh
docker compose restart nginx
```

---

### Issue 5: Nginx starts then stops

**Symptoms:**
```
docker compose ps shows nginx as "Exited"
```

**Check logs:**
```bash
docker compose logs nginx | tail -50
```

**Common causes:**
- Configuration file error (check `nginx.conf`)
- Port already in use
- Missing SSL certificates

**Fix:**
```bash
# Regenerate certificates
bash generate-ssl.sh

# Restart
docker compose restart nginx

# Check logs again
docker compose logs nginx
```

---

## 📋 Deployment Checklist

After running deployment script, verify:

- [ ] No errors in deployment output
- [ ] All 4 containers are "Up" and healthy:
  ```bash
  docker compose ps
  ```
- [ ] Nginx is responding:
  ```bash
  curl -I http://localhost/
  ```
- [ ] API is responding:
  ```bash
  curl -k https://localhost/api/v1/health
  ```
- [ ] Database migrations completed:
  ```bash
  docker compose logs api | grep "migrations"
  ```
- [ ] Site accessible from browser:
  ```
  https://staging.aaryacloud.com
  ```

---

## 🔧 Manual Nginx Restart

If you need to restart just Nginx without restarting everything:

```bash
# Restart Nginx
docker compose restart nginx

# Or rebuild and restart
docker compose down
docker compose up -d
```

---

## 📊 Service Health Check

```bash
# Check all services
docker compose ps

# Check API
curl -k https://staging.aaryacloud.com/api/v1/health

# Check database
docker compose exec -T postgres psql -U aaryacloud -d aaryacloud -c "SELECT 1;"

# Check Nginx
docker compose logs nginx | head -20
```

---

## 🗑️ Full Reset (Last Resort)

If nothing works, completely reset the deployment:

```bash
# Stop and remove everything
docker compose down -v

# Remove old certificates  
rm -rf nginx_certs

# Generate new certificates
bash generate-ssl.sh

# Start fresh
docker compose up -d

# Wait for services
sleep 20

# Run migrations
docker compose exec -T api npx prisma migrate deploy

# Check status
docker compose ps
curl -k https://localhost/api/v1/health
```

---

## 📞 Still Not Working?

1. **Check the deployment log:**
   ```bash
   tail -100 deployment.log
   ```

2. **Check all service logs:**
   ```bash
   docker compose logs
   ```

3. **Check specific service:**
   ```bash
   docker compose logs nginx    # Nginx errors
   docker compose logs api      # API errors
   docker compose logs postgres # Database errors
   ```

4. **Verify ports are open:**
   ```bash
   netstat -tlnp | grep -E ':(80|443|4000|5432)'
   ```

5. **Check DNS/Routing:**
   ```bash
   nslookup staging.aaryacloud.com
   curl -v https://staging.aaryacloud.com  # Shows full connection details
   ```

---

## ✅ Success Indicators

Your deployment is successful when:

✅ `curl -k https://staging.aaryacloud.com` returns HTML  
✅ `curl -k https://staging.aaryacloud.com/api/v1/health` returns JSON  
✅ `docker compose ps` shows 4 containers all "Up"  
✅ Browser shows `https://staging.aaryacloud.com` (HTTPS!)  
✅ No SSL certificate rejection (or just accept the warning)  

---

## 📚 Reference Files

- **MANUAL_DEPLOYMENT.sh** - Automated deployment script
- **DEPLOYMENT_INSTRUCTIONS.md** - Step-by-step guide
- **nginx.conf** - Nginx configuration
- **generate-ssl.sh** - SSL certificate script
- **docker-compose.yml** - Docker configuration

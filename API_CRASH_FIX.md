# 🔴 API Container Crash Fix

## Problem
Your site shows **"Site is unavailable"** because the API container is crashing with **exit code 1**.

```
API container: exiting (exit code 1)
Nginx: not running (depends on API being healthy)
Result: "Site Unavailable"
```

## Root Cause
The API crashes on startup because:
1. **Missing environment variables** in `.env` file
2. **Invalid `DATABASE_URL`** configuration
3. **Missing `ACCESS_TOKEN_SECRET`** (required, minimum 32 characters)
4. **Database migrations not running** before API starts

## ✅ Quick Fix (Recommended)

### Option 1: Automated Complete Fix (1-2 minutes)

SSH to VPS and run:
```bash
cd /var/www/staging.aaryacloud.com/AaryaCloudSource
bash COMPLETE_FIX.sh
```

**What it does:**
- ✅ Verifies all environment variables
- ✅ Rebuilds Docker images
- ✅ Restarts all services
- ✅ Runs database migrations
- ✅ Performs health checks
- ✅ Shows detailed diagnostics

### Option 2: Targeted API Fix (30 seconds)

SSH to VPS and run:
```bash
cd /var/www/staging.aaryacloud.com/AaryaCloudSource
bash FIX_API_CRASH.sh
```

**What it does:**
- ✅ Rebuilds just the API image
- ✅ Restarts containers
- ✅ Checks health

### Option 3: Run Diagnostics First

SSH to VPS and run:
```bash
cd /var/www/staging.aaryacloud.com/AaryaCloudSource
bash DIAGNOSE.sh
```

**What it shows:**
- Docker container status
- API logs (last 50 lines)
- Environment variables
- Database connectivity
- Port availability

---

## 🔧 Manual Fix (If Scripts Fail)

### Step 1: SSH to VPS
```bash
ssh root@189.72.188.201
cd /var/www/staging.aaryacloud.com/AaryaCloudSource
```

### Step 2: Check API Logs
```bash
docker compose logs api -n 100
```

**Look for errors like:**
```
Error: DATABASE_URL is required
Error: ACCESS_TOKEN_SECRET must be at least 32 characters
```

### Step 3: Verify .env File
```bash
cat .env
```

**Must have these variables:**
```
NODE_ENV=production
PORT=4000
DATABASE_URL=postgresql://aaryacloud:aaryacloud@postgres:5432/aaryacloud?schema=public
ACCESS_TOKEN_SECRET=your-secret-at-least-32-characters-long
CORS_ORIGINS=https://staging.aaryacloud.com
UPLOAD_DIR=/data/uploads
MAX_UPLOAD_BYTES=5000000
WEB_APP_URL=https://staging.aaryacloud.com
```

### Step 4: If Variables Are Missing

Edit `.env` file:
```bash
nano .env
```

Add or update missing variables. **Important:**
- `DATABASE_URL` must point to `postgres` (Docker hostname), not `localhost`
- `ACCESS_TOKEN_SECRET` must be at least 32 characters
- `CORS_ORIGINS` should match your domain

Save and exit (Ctrl+O, Enter, Ctrl+X).

### Step 5: Restart Services
```bash
# Stop all containers
docker compose down

# Rebuild API image
docker compose build --no-cache api

# Start services
docker compose up -d

# Wait for services to initialize
sleep 10

# Run migrations
docker compose exec -T api npx prisma migrate deploy
```

### Step 6: Verify API is Running
```bash
# Check container status
docker compose ps

# Check API logs
docker compose logs api -n 50

# Test API
curl http://localhost:4000/api/v1/health
```

---

## 🧪 Testing After Fix

### Test 1: Local API Test
```bash
curl http://localhost:4000/api/v1/health
```

Expected response:
```json
{"status": "ok", "timestamp": "..."}
```

### Test 2: Local Nginx Test
```bash
curl -I http://localhost/
```

Expected response:
```
HTTP/1.1 301 Moved Permanently
Location: https://localhost/
```

### Test 3: HTTPS Test
```bash
curl -k -I https://localhost/
```

Expected response:
```
HTTP/1.1 200 OK
Server: nginx
```

### Test 4: Remote Test
```bash
# From your local machine (not VPS)
curl -k https://staging.aaryacloud.com/api/v1/health
```

Expected response: JSON health check

---

## 🐛 Common Issues & Fixes

### Issue 1: "DATABASE_URL is required"

**Fix:**
```bash
# Check if .env has DATABASE_URL
grep DATABASE_URL .env

# If missing, add it:
echo "DATABASE_URL=postgresql://aaryacloud:aaryacloud@postgres:5432/aaryacloud?schema=public" >> .env

# Restart API
docker compose restart api
```

**Important:** Use `postgres` as hostname (Docker network), not `localhost`.

---

### Issue 2: "ACCESS_TOKEN_SECRET must be at least 32 characters"

**Fix:**
```bash
# Generate a random 32+ character secret
openssl rand -hex 32

# Add to .env (output is your secret)
nano .env
# Add line: ACCESS_TOKEN_SECRET=<paste-output-here>

# Restart API
docker compose restart api
```

---

### Issue 3: "error while interpolating services.api.environment"

**Fix:**
```bash
# Check .env format is correct
grep "^[A-Z_]*=" .env

# Remove any lines with just `=` or empty values
nano .env

# Should look like:
# VARIABLE_NAME=value_here (no spaces around =)

# Restart
docker compose restart api
```

---

### Issue 4: API Crashes, Then Nginx Can't Start

**Root Cause:** Nginx depends on API being healthy. If API crashes, Nginx won't start.

**Fix:**
1. Fix the API issue (usually missing env vars)
2. Restart both: `docker compose restart`
3. Wait 10 seconds for API to fully initialize
4. Check: `curl http://localhost:4000/api/v1/health`

---

### Issue 5: "Connection refused on port 4000"

**Check API is running:**
```bash
docker compose ps | grep api

# Should show: api  ... Up  (not Exited)
```

**If Exited:**
```bash
# Check why it crashed
docker compose logs api -n 100

# Common: missing DATABASE_URL or ACCESS_TOKEN_SECRET in .env
```

---

## 📋 Complete Diagnostic Checklist

Run through this to identify the issue:

```bash
cd /var/www/staging.aaryacloud.com/AaryaCloudSource

# 1. Check container status
docker compose ps

# 2. Check API logs
docker compose logs api -n 100

# 3. Check environment variables
grep -E "^(DATABASE_URL|ACCESS_TOKEN_SECRET|CORS_ORIGINS)" .env

# 4. Test database connection
docker compose exec -T postgres psql -U aaryacloud -d aaryacloud -c "SELECT NOW();"

# 5. Check if .env is readable by containers
ls -la .env

# 6. Test API startup
docker compose exec -T api echo "API running"

# 7. Check all logs at once
docker compose logs

# 8. If nothing works, full reset
docker compose down -v
docker compose build --no-cache
docker compose up -d
docker compose exec -T api npx prisma migrate deploy
```

---

## ⚡ Automated Scripts Available

### COMPLETE_FIX.sh
Full end-to-end solution. Handles everything.
```bash
bash COMPLETE_FIX.sh
```

### FIX_API_CRASH.sh
Focused on just fixing API crash and rebuilding.
```bash
bash FIX_API_CRASH.sh
```

### DIAGNOSE.sh
Generates detailed diagnostic report.
```bash
bash DIAGNOSE.sh
```

---

## 🎯 Success Indicators

Your fix is successful when:

✅ `docker compose ps` shows all containers as "Up"  
✅ `curl http://localhost:4000/api/v1/health` returns JSON  
✅ `curl -k https://localhost/` redirects to HTTPS  
✅ `curl -k https://staging.aaryacloud.com/api/v1/health` works  
✅ Browser shows site at `https://staging.aaryacloud.com` (HTTPS!)  
✅ No "Site Unavailable" error  

---

## 📞 Still Not Working?

1. **Run diagnostics:**
   ```bash
   bash DIAGNOSE.sh | tee diagnostic.log
   ```

2. **Check all logs:**
   ```bash
   docker compose logs | tee all_logs.log
   ```

3. **Full reset:**
   ```bash
   docker compose down -v
   docker system prune -f
   bash COMPLETE_FIX.sh
   ```

4. **Manual environment check:**
   ```bash
   # View all current environment
   docker compose exec -T api env | grep -E "NODE_ENV|DATABASE|SECRET|CORS"
   ```

5. **Check database directly:**
   ```bash
   docker compose exec -T postgres psql -U aaryacloud -d aaryacloud
   # At prompt: SELECT table_name FROM information_schema.tables WHERE table_schema='public';
   # Then: \q to exit
   ```

---

## 📚 Reference

- **Configuration files:**
  - `.env` - Environment variables for Docker
  - `docker-compose.yml` - Service definitions
  - `nginx.conf` - Nginx reverse proxy config

- **API startup:**
  - `api/src/config.ts` - Validation of environment variables
  - `api/package.json` - Scripts (start, build, etc.)
  - `api/dist/server.js` - Compiled API entry point

- **Logs locations:**
  - API: `docker compose logs api`
  - Nginx: `docker compose logs nginx`
  - Database: `docker compose logs postgres`

---

## ✅ Timeline

| Action | Time |
|--------|------|
| SSH + run COMPLETE_FIX.sh | 1-2 minutes |
| Docker image build | 1-2 minutes |
| Services startup | 10-15 seconds |
| Migrations | 5-10 seconds |
| **Total** | **2-5 minutes** |

After that, your site will be live!

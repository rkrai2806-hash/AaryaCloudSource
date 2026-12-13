# 🚀 Fix for "Site is Unavailable" Error

## Quick Summary

**Problem:** `staging.aaryacloud.com` shows "Site is unavailable"  
**Cause:** API container is crashing (exit code 1)  
**Solution:** Run automated fix script

---

## 🎯 What to Do RIGHT NOW

### SSH to VPS
```bash
ssh root@189.72.188.201
```

### Navigate to Project
```bash
cd /var/www/staging.aaryacloud.com/AaryaCloudSource
```

### Run the Fix
```bash
bash COMPLETE_FIX.sh
```

**That's it!** Wait 2-5 minutes for the fix to complete, then your site will be live.

---

## 📂 Available Resources

### Automated Fix Scripts

1. **COMPLETE_FIX.sh** ⭐ RECOMMENDED
   - Full end-to-end fix
   - Verifies environment
   - Rebuilds services
   - Runs migrations
   - Performs health checks
   - **Use this first!**

2. **FIX_API_CRASH.sh**
   - Focused on API rebuild
   - Faster than COMPLETE_FIX
   - Use if API is the only issue

3. **DIAGNOSE.sh**
   - Generates diagnostic report
   - Shows exact errors
   - Use to understand the issue first

### Detailed Documentation

1. **API_CRASH_FIX.md** ⭐ RECOMMENDED
   - Comprehensive guide
   - Root cause analysis
   - Multiple solutions
   - Common issues & fixes
   - Troubleshooting section

2. **TROUBLESHOOTING_SITE_UNAVAILABLE.md**
   - General troubleshooting
   - Service health checks
   - Full reset procedures

3. **DEPLOYMENT_INSTRUCTIONS.md**
   - Full deployment guide
   - Manual step-by-step
   - Testing procedures

4. **QUICK_FIX.txt**
   - One-page reference
   - Exact commands to run

---

## 🔥 Choose Your Path

### Path 1: Just Fix It (Easiest)
```bash
bash COMPLETE_FIX.sh
```
✅ Automated  
✅ Handles everything  
⏱️ 3-5 minutes  

### Path 2: Understand First (Recommended)
```bash
bash DIAGNOSE.sh           # See what's wrong
# Review the output
bash COMPLETE_FIX.sh       # Then fix it
```
✅ Learn the issue  
✅ Then fix with confidence  
⏱️ 5-7 minutes  

### Path 3: Manual Fix (Advanced)
1. Read `API_CRASH_FIX.md`
2. Run commands manually
3. Full control over process
⏱️ 10-15 minutes  

---

## 🧪 Verify It Works

After running the fix:

```bash
# Test 1: API locally
curl http://localhost:4000/api/v1/health

# Test 2: Check containers
docker compose ps

# Test 3: Nginx status
curl -I http://localhost/

# Test 4: Remote test (from your machine)
curl -k https://staging.aaryacloud.com/api/v1/health
```

---

## 🆘 Troubleshooting

### If Fix Fails

1. **Check logs:**
   ```bash
   docker compose logs api -n 100
   ```

2. **Run diagnostic:**
   ```bash
   bash DIAGNOSE.sh
   ```

3. **Check .env variables:**
   ```bash
   grep -E "DATABASE_URL|ACCESS_TOKEN_SECRET" .env
   ```

4. **Manual reset:**
   ```bash
   docker compose down -v
   docker compose build --no-cache
   docker compose up -d
   ```

### Common Issues

**"DATABASE_URL is required"**
- Check .env has DATABASE_URL
- Must use `postgres` as hostname, not `localhost`

**"ACCESS_TOKEN_SECRET must be at least 32 characters"**
- .env must have ACCESS_TOKEN_SECRET
- Must be 32+ characters long

**"API container exited (1)"**
- Run: `docker compose logs api -n 50`
- Usually missing environment variable

---

## 📚 Quick Reference

| Command | Purpose |
|---------|---------|
| `bash COMPLETE_FIX.sh` | Full automated fix |
| `bash FIX_API_CRASH.sh` | Rebuild API only |
| `bash DIAGNOSE.sh` | Generate report |
| `docker compose ps` | Show container status |
| `docker compose logs api -n 100` | View API logs |
| `curl http://localhost:4000/api/v1/health` | Test API |
| `curl -k https://staging.aaryacloud.com/api/v1/health` | Test remote |

---

## ✅ Success Checklist

- [ ] Ran `bash COMPLETE_FIX.sh` without errors
- [ ] `docker compose ps` shows all containers "Up"
- [ ] `curl http://localhost:4000/api/v1/health` returns JSON
- [ ] `curl -k https://staging.aaryacloud.com/api/v1/health` works
- [ ] Browser shows site at `https://staging.aaryacloud.com`
- [ ] No "Site Unavailable" error

---

## 📞 Still Need Help?

1. **Read API_CRASH_FIX.md** - Most comprehensive guide
2. **Run DIAGNOSE.sh** - Shows exact errors
3. **Check TROUBLESHOOTING_SITE_UNAVAILABLE.md** - Additional solutions
4. **Review docker compose logs** - Container error messages

---

## 🎯 Expected Timeline

| Step | Time |
|------|------|
| SSH Connection | < 1 minute |
| Run script | 2-5 minutes |
| Services startup | Included above |
| **Total** | **3-6 minutes** |

---

## 📖 Document Guide

```
README_FIX_SITE_UNAVAILABLE.md (this file)
├── Quick start
├── Available resources
└── Quick reference

API_CRASH_FIX.md ⭐
├── Root cause
├── Automated fixes
├── Manual fixes
├── Troubleshooting
└── Diagnostic checklist

QUICK_FIX.txt
└── One-page commands

COMPLETE_FIX.sh (script)
├── Verifies environment
├── Rebuilds images
├── Restarts services
├── Runs migrations
└── Health checks

FIX_API_CRASH.sh (script)
├── Rebuilds API
├── Restarts containers
└── Performs checks

DIAGNOSE.sh (script)
└── Diagnostic report
```

---

## 🚀 Let's Go!

```bash
# 1. SSH
ssh root@189.72.188.201

# 2. Navigate
cd /var/www/staging.aaryacloud.com/AaryaCloudSource

# 3. Fix
bash COMPLETE_FIX.sh

# 4. Wait 3-5 minutes

# 5. Enjoy! 🎉
```

Your site will be live in minutes!

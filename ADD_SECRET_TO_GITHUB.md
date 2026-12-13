# 🚀 ADD SSH KEY TO GITHUB - STEP BY STEP GUIDE

## ⚡ Quick Summary

SSH key has been generated and **private key is already copied to your clipboard**. Now you just need to add it to GitHub as a secret.

---

## 📋 Step-by-Step Instructions

### Step 1: Open GitHub Settings
**Go to this URL:**
```
https://github.com/rkrai2806-hash/AaryaCloudSource/settings/secrets/actions
```

Or manually:
1. Go to: https://github.com/rkrai2806-hash/AaryaCloudSource
2. Click: **Settings** (top right)
3. Left sidebar: Click **Secrets and variables** → **Actions**

---

### Step 2: Create New Secret

1. **Click:** "New repository secret" (green button)

2. **Fill in the form:**

   **Name Field:**
   ```
   VPS_SSH_PRIVATE_KEY
   ```
   (Exactly as shown - this is case-sensitive)

   **Secret Field:**
   - Paste the private key (already in your clipboard)
   - Should start with: `-----BEGIN OPENSSH PRIVATE KEY-----`
   - Should end with: `-----END OPENSSH PRIVATE KEY-----`
   - Should look like this:
   ```
   -----BEGIN OPENSSH PRIVATE KEY-----
   b3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAAAMwAAAAtzc2gtZW
   QyNTUxOQAAACDT3Iee0vaeWOihLPHA+UD6ZTm7GFaI25L9MjFUkkyOvQAAAJgNhAuyDYQL
   sgAAAAtzc2gtZWQyNTUxOQAAACDT3Iee0vaeWOihLPHA+UD6ZTm7GFaI25L9MjFUkkyOvQ
   AAAEB1FrnoTa7ganWe7Ftp0BzP5q3AoKftAVmGunJ4mKPpdtPch57S9p5Y6KEs8cD5QPpl
   ObsYVojbkv0yMVSSTI69AAAAEkdpdEh1YiBBY3Rpb25zIFZQUwECAw==
   -----END OPENSSH PRIVATE KEY-----
   ```

3. **Click:** "Add secret" (green button)

---

### Step 3: Verify Secret was Added

1. Go back to: https://github.com/rkrai2806-hash/AaryaCloudSource/settings/secrets/actions
2. You should see: `VPS_SSH_PRIVATE_KEY` in the list (without showing the value)
3. ✅ Secret successfully added!

---

## 🚀 Now Deploy Your Code

### Option 1: Manual Trigger (Recommended for first deployment)

1. Go to: **GitHub Actions tab**
   - URL: https://github.com/rkrai2806-hash/AaryaCloudSource/actions

2. Click: **"Deploy to VPS"** workflow on the left

3. Click: **"Run workflow"** button (blue)
   - Leave branch as "main"
   - Click: **"Run workflow"**

4. **Watch the deployment:**
   - Workflow will start running
   - You'll see three jobs:
     - ✅ Validate Code (lint, build, test)
     - 🚀 Deploy to VPS (SSH to VPS, start containers)
     - 📢 Notify (report status)

### Option 2: Automatic Trigger (For future deployments)

After this works once, every time you push to main branch:
```bash
git push origin main
```
The deployment will automatically run!

---

## 🔍 Monitor Deployment

### In Real-Time
1. Go to: GitHub Actions → Deploy to VPS workflow
2. Click the latest run
3. Click each job to see logs
4. Watch for ✅ PASSED or ❌ FAILED status

### Expected Timeline

| Phase | Time | What's Happening |
|-------|------|-----------------|
| Validate | ~1 min | Running linting, build, tests |
| Deploy | ~2-3 min | Connecting to VPS, pulling code, building Docker |
| Health Check | ~30s | Verifying API is responding |
| **Total** | **~4-5 min** | Deployment complete! |

---

## ✅ Verify Deployment Success

### In GitHub Actions
- Look for: ✅ All jobs passed
- Check "Deploy to VPS" logs for: "Deployment completed successfully!"

### On VPS
```bash
# Check if containers are running
docker-compose -f /var/www/staging.aaryacloud.com/AaryaCloudSource/docker-compose.yml ps

# View API logs
docker-compose -f /var/www/staging.aaryacloud.com/AaryaCloudSource/docker-compose.yml logs api

# Test API
curl http://189.72.188.201:4000/api/v1/health
```

### Expected API Response
```json
{"data":{"status":"ok"}}
```

---

## 🆘 If Something Goes Wrong

### Error: "Permission denied (publickey)"
- SSH key wasn't added to GitHub correctly
- Check that the entire key was pasted (from BEGIN to END)
- Verify no extra spaces or line breaks

### Error: "API not responding after deployment"
- Check Docker containers are running: `docker-compose ps`
- Check logs: `docker-compose logs api`
- Verify `.env` file exists on VPS: `/var/www/staging.aaryacloud.com/AaryaCloudSource/api/.env`

### Error: "Docker build failed"
- Check VPS has enough disk space: `df -h`
- Check Docker is running: `docker ps`
- Review full error in GitHub Actions logs

---

## 📚 Reference

**GitHub Secret Name:** `VPS_SSH_PRIVATE_KEY`  
**SSH Key Location:** `C:\Users\rkrai\.ssh\vps_deploy`  
**VPS Target:** `189.72.188.201`  
**Deploy Path:** `/var/www/staging.aaryacloud.com/AaryaCloudSource`  

---

## ✨ You're All Set!

The hardest part is done. Now just:
1. ✅ Add the secret to GitHub (following steps above)
2. ✅ Trigger the workflow
3. ✅ Watch it deploy!

**The workflow will:**
- Validate your code (lint, build, test)
- SSH to your VPS
- Deploy and start the application
- Run health checks
- Report back with status

**Deployment time:** ~4-5 minutes total

---

**Next Step:** Add the secret to GitHub and trigger deployment! 🚀

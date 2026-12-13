# 🚀 AaryaCloudSource Deployment Workflow - Quick Reference

## ✅ Workflow Created
- **File**: `.github/workflows/deploy.yml`
- **Status**: Ready to use
- **Last Updated**: 2026-12-13

---

## 🎯 Deployment Target
| Setting | Value |
|---------|-------|
| **VPS IP** | 189.72.188.201 |
| **SSH User** | root |
| **Deploy Path** | `/var/www/staging.aaryacloud.com/AaryaCloudSource` |
| **Auth Method** | SSH Private Key |
| **Secret Name** | `VPS_SSH_PRIVATE_KEY` |

---

## 📋 Workflow Jobs

### 1️⃣ **Validate** (Runs First)
- Checks out code
- Installs all dependencies
- Runs ESLint validation
- Builds Next.js frontend
- Builds Express API
- Runs API test suite
- **Status Required**: ✅ PASS to proceed to deploy

### 2️⃣ **Deploy** (If Validate Passes)
- Sets up SSH connection
- Clones/updates repo on VPS
- Installs production dependencies
- Builds applications
- Starts Docker containers via docker-compose
- Runs database migrations
- Performs health checks

### 3️⃣ **Notify** (Final Status)
- Reports success/failure
- Provides deployment URL

---

## 🔑 Required GitHub Secret

**Name**: `VPS_SSH_PRIVATE_KEY`

**To set up:**
1. Generate SSH key (or use existing):
   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/vps_deploy
   ```

2. Add public key to VPS:
   ```bash
   ssh-copy-id -i ~/.ssh/vps_deploy.pub root@189.72.188.201
   ```

3. Add to GitHub (Settings → Secrets → New repository secret):
   - Paste entire contents of `~/.ssh/vps_deploy` (private key)

---

## ⚙️ VPS Prerequisites

Before workflow will work, ensure VPS has:

✅ Node.js 22+
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
```

✅ Docker & Docker Compose
```bash
curl -fsSL https://get.docker.com | sh
sudo curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

✅ Git
```bash
sudo apt-get install -y git
```

✅ Deployment directory
```bash
mkdir -p /var/www/staging.aaryacloud.com/AaryaCloudSource
```

---

## 🌍 Environment Files on VPS

Create these on your VPS:

### `/var/www/staging.aaryacloud.com/AaryaCloudSource/api/.env`
```env
NODE_ENV=production
PORT=4000
DATABASE_URL=postgresql://aaryacloud:aaryacloud@db:5432/aaryacloud?schema=public
ACCESS_TOKEN_SECRET=<32+ character secret>
CORS_ORIGINS=https://staging.aaryacloud.com
WEB_APP_URL=https://staging.aaryacloud.com
```

---

## 🚀 How to Deploy

### Automatic (Recommended)
1. Push code to `main` or `master` branch:
   ```bash
   git push origin main
   ```
2. GitHub Actions automatically runs validation and deploys
3. Monitor progress in GitHub → Actions tab

### Manual Trigger
1. Go to: Repository → Actions → "Deploy to VPS"
2. Click "Run workflow"
3. Select branch and confirm

---

## ✔️ Verify Deployment

After workflow completes:

1. **Check GitHub Actions logs**:
   - Repository → Actions → Select run → Review logs

2. **Test API endpoint**:
   ```bash
   curl http://189.72.188.201:4000/api/v1/health
   ```

3. **SSH to VPS and check**:
   ```bash
   ssh root@189.72.188.201
   cd /var/www/staging.aaryacloud.com/AaryaCloudSource
   docker-compose ps
   docker-compose logs -f api
   ```

---

## 📊 Trigger Events

| Event | Behavior |
|-------|----------|
| **Push to main/master** | Auto-triggers deploy |
| **Manual workflow_dispatch** | Manual trigger via UI |
| **Other branches** | Only validation, no deploy |

---

## 🛑 If Deployment Fails

1. **Check GitHub Actions logs** for specific error
2. **Common issues**:
   - SSH key not set up → Add `VPS_SSH_PRIVATE_KEY` secret
   - Docker not installed → Install Docker on VPS
   - Database connection → Check PostgreSQL running
   - Port conflicts → Verify ports 3000, 4000 available

3. **Rollback**:
   ```bash
   ssh root@189.72.188.201
   cd /var/www/staging.aaryacloud.com/AaryaCloudSource
   git reset --hard <previous-commit>
   docker-compose down && docker-compose up -d
   ```

---

## 📚 Documentation

- Full guide: `.github/DEPLOYMENT.md`
- Workflow file: `.github/workflows/deploy.yml`
- Troubleshooting: See DEPLOYMENT.md

---

## ✨ Next Steps

1. ✅ Commit workflow files to repo:
   ```bash
   git add .github/
   git commit -m "Add GitHub Actions deployment workflow"
   git push origin main
   ```

2. ✅ Set up `VPS_SSH_PRIVATE_KEY` secret in GitHub

3. ✅ Prepare VPS (install Node.js, Docker)

4. ✅ Create `.env` file on VPS

5. ✅ Trigger manual deployment or push to main

6. ✅ Monitor GitHub Actions logs

---

**Happy Deploying! 🎉**

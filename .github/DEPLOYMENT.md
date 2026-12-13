# Deployment Configuration Guide

## Overview
This GitHub Actions workflow automatically deploys your AaryaCloudSource application to your VPS at `189.72.188.201`.

## Workflow Details

### Trigger Events
- **Automatic**: Triggered on push to `main` or `master` branches
- **Manual**: Can be triggered manually via GitHub Actions UI (workflow_dispatch)

### Deployment Flow

#### 1. **Validation Job** ✅
Runs linting, type checking, and tests:
- Installs dependencies for frontend and API
- Runs ESLint validation
- Builds Next.js frontend
- Builds Express API backend
- Runs API test suite

#### 2. **Deploy Job** 🚀
Deploys to VPS only if validation passes:
- Sets up SSH connection using `VPS_SSH_PRIVATE_KEY` secret
- Clones/updates repository on VPS
- Installs production dependencies
- Builds applications
- Starts Docker containers
- Runs database migrations
- Performs health checks

#### 3. **Notify Job** 📢
Reports final deployment status

## Prerequisites

### VPS Setup Required
Before the workflow will work, you need to prepare your VPS:

1. **Install Node.js 22+**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

2. **Install Docker & Docker Compose**
   ```bash
   curl -fsSL https://get.docker.com -o get-docker.sh
   sudo sh get-docker.sh
   sudo usermod -aG docker root
   
   sudo curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
   sudo chmod +x /usr/local/bin/docker-compose
   ```

3. **Install Git**
   ```bash
   sudo apt-get install -y git
   ```

4. **Create deployment directory**
   ```bash
   mkdir -p /var/www/staging.aaryacloud.com/AaryaCloudSource
   chmod -R 755 /var/www
   ```

5. **Set up SSH for GitHub (if using private repos)**
   ```bash
   # Generate SSH key (or add existing one)
   ssh-keyscan -H github.com >> ~/.ssh/known_hosts
   ```

## GitHub Secrets Configuration

### Required Secret: `VPS_SSH_PRIVATE_KEY`

This secret stores your private SSH key for connecting to the VPS.

**To set it up:**

1. Generate SSH key pair (if you don't have one):
   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/vps_deploy -C "GitHub Actions"
   ```

2. Add public key to VPS root's authorized_keys:
   ```bash
   cat ~/.ssh/vps_deploy.pub | ssh root@189.72.188.201 "cat >> ~/.ssh/authorized_keys"
   ```

3. Add private key as GitHub Secret:
   - Go to: Repository → Settings → Secrets and variables → Actions
   - Click "New repository secret"
   - Name: `VPS_SSH_PRIVATE_KEY`
   - Value: (paste contents of `~/.ssh/vps_deploy`)

## Environment Variables on VPS

The workflow expects environment variables on the VPS. Create `.env` files:

### `/var/www/staging.aaryacloud.com/AaryaCloudSource/api/.env`
```env
NODE_ENV=production
PORT=4000
DATABASE_URL=postgresql://aaryacloud:aaryacloud@db:5432/aaryacloud?schema=public
ACCESS_TOKEN_SECRET=your-secret-key-at-least-32-chars
CORS_ORIGINS=https://staging.aaryacloud.com
UPLOAD_DIR=./uploads
MAX_UPLOAD_BYTES=5000000
SMTP_URL=smtp://your-smtp-url
MAIL_FROM=noreply@aaryacloud.com
WEB_APP_URL=https://staging.aaryacloud.com
ADMIN_EMAIL=admin@aaryacloud.com
ADMIN_PASSWORD=your-secure-password
```

## Docker Compose Configuration

Ensure your `docker-compose.yml` is properly configured:
- API service listens on port 4000
- Database service (PostgreSQL) is configured
- Volumes are mapped correctly
- Environment variables are referenced

## Deployment Process

1. **Push code to main/master branch**:
   ```bash
   git push origin main
   ```

2. **GitHub Actions automatically**:
   - Runs validation (lint, build, test)
   - On success, deploys to VPS
   - Performs health checks
   - Sends status notification

3. **Monitor deployment**:
   - View logs in GitHub Actions tab
   - Check application at `http://staging.aaryacloud.com` or `http://189.72.188.201`

## Troubleshooting

### SSH Connection Failed
- Verify `VPS_SSH_PRIVATE_KEY` secret is set correctly
- Check public key is in VPS `~/.ssh/authorized_keys`
- Run: `ssh -i ~/.ssh/vps_deploy root@189.72.188.201` to test

### Docker Build Failed
- SSH to VPS and check Docker status: `docker ps`
- Review Docker logs: `docker logs <container_id>`
- Ensure sufficient disk space: `df -h`

### Database Migration Failed
- SSH to VPS and check PostgreSQL: `docker ps | grep postgres`
- Verify database connection in `api/.env`
- Check migration files exist: `api/prisma/migrations/`

### Application Not Responding
- SSH to VPS and verify containers: `docker-compose ps`
- Check logs: `docker-compose logs -f api`
- Verify ports: `netstat -tuln | grep 4000`

## Rollback

To rollback to a previous version:
```bash
ssh root@189.72.188.201
cd /var/www/staging.aaryacloud.com/AaryaCloudSource
git reset --hard <commit-hash>
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

## Manual Deployment

To manually trigger deployment:
1. Go to Repository → Actions → "Deploy to VPS"
2. Click "Run workflow"
3. Select branch and click "Run workflow"

## Monitoring & Logs

**View real-time logs on VPS:**
```bash
ssh root@189.72.188.201
cd /var/www/staging.aaryacloud.com/AaryaCloudSource
docker-compose logs -f api
docker-compose logs -f web  # if running Next.js in container
```

**GitHub Actions Logs:**
- Repository → Actions → Select workflow run → View logs

## Security Best Practices

✅ Use SSH keys instead of passwords
✅ Store secrets in GitHub Secrets, never in code
✅ Use strong access tokens and passwords
✅ Enable branch protection rules
✅ Review deployment logs for suspicious activity
✅ Keep SSH key safe and rotate periodically
✅ Use separate SSH keys for different environments

## Support & Issues

For issues with the workflow:
1. Check GitHub Actions logs for specific errors
2. SSH to VPS and manually verify commands
3. Review docker-compose.yml configuration
4. Ensure all prerequisites are installed on VPS

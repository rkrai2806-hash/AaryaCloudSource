# 🔐 GitHub Secrets Setup Guide

The deployment requires GitHub secrets for environment variables. Follow these steps to add them:

## Required Secrets

### 1. `ACCESS_TOKEN_SECRET` (Required)
A secret key for signing JWT tokens. Must be at least 32 characters.

**Generated secure token:**
```
ieg1P85bEowmpCWdF20DHsqv3yLRzX6xUjl4hYua
```

**How to add:**
1. Go to: **Repository Settings** → **Secrets and variables** → **Actions**
2. Click: **New repository secret**
3. **Name:** `ACCESS_TOKEN_SECRET`
4. **Value:** `ieg1P85bEowmpCWdF20DHsqv3yLRzX6xUjl4hYua`
5. Click: **Add secret**

---

### 2. `CORS_ORIGINS` (Optional - has default)
Comma-separated list of allowed CORS origins.

**Default value (if not set):**
```
http://localhost:3000,http://staging.aaryacloud.com
```

**How to add (if you need custom origins):**
1. Go to: **Repository Settings** → **Secrets and variables** → **Actions**
2. Click: **New repository secret**
3. **Name:** `CORS_ORIGINS`
4. **Value:** `https://yourdomain.com,https://www.yourdomain.com`
5. Click: **Add secret**

---

### 3. `ADMIN_EMAIL` (Optional)
Email address for the admin account (if auto-creating admin).

**How to add:**
1. Go to: **Repository Settings** → **Secrets and variables** → **Actions**
2. Click: **New repository secret**
3. **Name:** `ADMIN_EMAIL`
4. **Value:** `admin@example.com`
5. Click: **Add secret**

---

### 4. `ADMIN_PASSWORD` (Optional)
Password for the admin account (if auto-creating admin). Should be at least 12 characters.

**How to add:**
1. Go to: **Repository Settings** → **Secrets and variables** → **Actions**
2. Click: **New repository secret**
3. **Name:** `ADMIN_PASSWORD`
4. **Value:** `YourSecurePassword123!`
5. Click: **Add secret**

---

## ✅ Quick Checklist

- [ ] Added `ACCESS_TOKEN_SECRET` to GitHub Secrets
- [ ] (Optional) Added `CORS_ORIGINS` if using custom domains
- [ ] (Optional) Added `ADMIN_EMAIL` if auto-creating admin
- [ ] (Optional) Added `ADMIN_PASSWORD` if auto-creating admin

---

## 🧪 After Adding Secrets

The workflow will automatically use these secrets on the next push or workflow dispatch:

**Option 1: Push a new commit**
```bash
git commit --allow-empty -m "Trigger deployment with secrets"
git push origin main
```

**Option 2: Manually trigger workflow**
1. Go to: **Repository** → **Actions** → **Deploy to VPS**
2. Click: **Run workflow**
3. Click: **Run workflow** (button)

---

## 🔍 Verifying Secrets Are Set

You can verify secrets are properly configured by checking GitHub Actions logs:

1. Go to: **Repository** → **Actions** → **Deploy to VPS**
2. Click the latest workflow run
3. Expand the **"Deploy to VPS"** job
4. Look for: **"Environment file created with secrets"** message
5. If you see this, secrets are working!

---

## ⚠️ Security Notes

- **Never commit secrets** to the repository
- **Store secure tokens safely** (use a password manager)
- **Rotate tokens periodically** for production
- **Don't share secrets** via email or chat
- Each secret is **encrypted** and **not visible** in logs

---

## 🚀 Deployment Flow

Once secrets are added:

1. ✅ Validation job runs (lint, build, test)
2. ✅ Secrets are loaded from GitHub
3. ✅ SSH connects to VPS (using VPS_SSH_PRIVATE_KEY)
4. ✅ Environment file (.env.production) is created on VPS
5. ✅ Docker Compose reads .env.production
6. ✅ Containers start with environment variables
7. ✅ Application runs successfully!

---

## 📋 Already Configured Secrets

These are already set up in GitHub:

- ✅ `VPS_SSH_PRIVATE_KEY` - Used to authenticate with VPS

---

## 🆘 Troubleshooting

**Error: "ACCESS_TOKEN_SECRET is missing a value"**
- Ensure `ACCESS_TOKEN_SECRET` is added to GitHub Secrets
- Wait a few seconds after adding before triggering workflow
- Check secret name is spelled exactly: `ACCESS_TOKEN_SECRET`

**Error: "Permission denied" on SSH**
- This is unrelated to environment variables
- Check VPS SSH key setup (see DEPLOYMENT_FAILURE_REPORT.md)

**Container won't start**
- Check Docker logs: GitHub Actions workflow → Verify deployment step
- Ensure ACCESS_TOKEN_SECRET is at least 32 characters
- Verify CORS_ORIGINS format (comma-separated URLs)

---

## 📞 Need Help?

If deployment still fails after adding secrets:
1. Check GitHub Actions logs for specific error messages
2. Verify secret names are spelled correctly
3. Ensure secret values don't have extra spaces or quotes
4. Try re-running the workflow manually

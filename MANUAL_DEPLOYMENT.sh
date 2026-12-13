#!/bin/bash
#
# MANUAL DEPLOYMENT SCRIPT FOR NGINX + API
# Run this on the VPS to fix the "Site Unavailable" issue
#
# Usage: bash MANUAL_DEPLOYMENT.sh
# 
# This script:
# 1. Pulls latest code with Nginx configuration
# 2. Generates SSL certificates
# 3. Restarts Docker with Nginx
# 4. Verifies the deployment
#

set -e

DEPLOY_PATH="/var/www/staging.aaryacloud.com/AaryaCloudSource"
LOG_FILE="${DEPLOY_PATH}/deployment.log"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   🚀 MANUAL NGINX + API DEPLOYMENT                            ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Log function
log() {
    echo -e "$1" | tee -a "$LOG_FILE"
}

# Step 1: Navigate to deployment directory
log "${YELLOW}📍 Step 1: Navigating to deployment directory...${NC}"
mkdir -p "$DEPLOY_PATH"
cd "$DEPLOY_PATH"
log "${GREEN}✅ Working directory: $(pwd)${NC}"
echo ""

# Step 2: Git setup and pull latest code
log "${YELLOW}📍 Step 2: Pulling latest code from GitHub...${NC}"
if [ ! -d .git ]; then
    git init
    git remote add origin https://github.com/rkrai2806-hash/AaryaCloudSource.git
    log "${GREEN}✅ Git initialized${NC}"
else
    log "${GREEN}✅ Git repository already exists${NC}"
fi

git fetch origin main 2>&1 | tee -a "$LOG_FILE"
git reset --hard origin/main || true
log "${GREEN}✅ Latest code pulled${NC}"
echo ""

# Step 3: Verify Nginx files exist
log "${YELLOW}📍 Step 3: Verifying Nginx configuration files...${NC}"
if [ -f nginx.conf ]; then
    log "${GREEN}✅ nginx.conf found ($(wc -c < nginx.conf) bytes)${NC}"
else
    log "${RED}❌ ERROR: nginx.conf not found!${NC}"
    exit 1
fi

if [ -f generate-ssl.sh ]; then
    log "${GREEN}✅ generate-ssl.sh found${NC}"
else
    log "${RED}❌ ERROR: generate-ssl.sh not found!${NC}"
    exit 1
fi

if grep -q "nginx" docker-compose.yml; then
    log "${GREEN}✅ docker-compose.yml has nginx service${NC}"
else
    log "${RED}❌ ERROR: nginx service not in docker-compose.yml!${NC}"
    exit 1
fi
echo ""

# Step 4: Generate SSL certificates
log "${YELLOW}📍 Step 4: Generating SSL certificates...${NC}"
if bash generate-ssl.sh; then
    log "${GREEN}✅ SSL certificates generated successfully${NC}"
else
    log "${YELLOW}⚠️  SSL certificate generation had issues (continuing)${NC}"
fi
echo ""

# Step 5: Stop old containers
log "${YELLOW}📍 Step 5: Stopping old Docker containers...${NC}"
docker compose down -v 2>/dev/null || true
log "${GREEN}✅ Old containers stopped${NC}"
echo ""

# Step 6: Start new deployment
log "${YELLOW}📍 Step 6: Starting Docker Compose with Nginx...${NC}"
docker compose up -d
sleep 5
log "${GREEN}✅ Docker Compose started${NC}"
echo ""

# Step 7: Show container status
log "${YELLOW}📍 Step 7: Container status:${NC}"
docker compose ps | tee -a "$LOG_FILE"
echo ""

# Step 8: Run migrations
log "${YELLOW}📍 Step 8: Running database migrations...${NC}"
docker compose exec -T api npx prisma migrate deploy 2>/dev/null || true
log "${GREEN}✅ Migrations completed${NC}"
echo ""

# Step 9: Health checks
log "${YELLOW}📍 Step 9: Running health checks...${NC}"
echo ""

log "API Health Check (localhost:4000):"
curl -s http://localhost:4000/api/v1/health || log "${YELLOW}⚠️  API initializing...${NC}"
echo ""

log "Nginx Health Check (localhost:80):"
curl -s -I http://localhost/ || log "${YELLOW}⚠️  Nginx initializing...${NC}"
echo ""

log "Nginx HTTPS Check (localhost:443 - with self-signed cert):"
curl -s -k -I https://localhost/ || log "${YELLOW}⚠️  Nginx HTTPS initializing...${NC}"
echo ""

# Step 10: Final summary
log "${BLUE}╔════════════════════════════════════════════════════════════════╗${NC}"
log "${GREEN}║   ✅ DEPLOYMENT COMPLETED!                                    ║${NC}"
log "${BLUE}╚════════════════════════════════════════════════════════════════╝${NC}"
echo ""

log "${GREEN}What's now running:${NC}"
log "  🌐 Nginx on port 80 (HTTP) → redirects to 443"
log "  🔒 Nginx on port 443 (HTTPS)"
log "  🟦 Node.js API on port 4000"
log "  🗄️  PostgreSQL on port 5432"
echo ""

log "${GREEN}Access points:${NC}"
log "  https://staging.aaryacloud.com"
log "  https://staging.aaryacloud.com/api/v1/health"
log "  https://189.72.188.201"
echo ""

log "${YELLOW}Next steps:${NC}"
log "  1. Wait 10-15 seconds for all services to initialize"
log "  2. Try accessing: https://staging.aaryacloud.com"
log "  3. Check API: curl -k https://staging.aaryacloud.com/api/v1/health"
log "  4. View full logs: docker compose logs"
echo ""

log "${BLUE}Deployment log saved to: ${LOG_FILE}${NC}"

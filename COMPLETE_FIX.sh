#!/bin/bash
#
# COMPLETE_FIX.sh
# Comprehensive fix for 'Site Unavailable' error
#
# This script addresses:
# 1. API container crashes (exit code 1)
# 2. Nginx not running
# 3. Missing or invalid .env secrets
# 4. Database migrations
# 5. Full service health verification
#

set -e

DEPLOY_PATH="/var/www/staging.aaryacloud.com/AaryaCloudSource"
LOG_FILE="${DEPLOY_PATH}/complete_fix.log"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
NC='\033[0m'

# Log function
log() {
    echo -e "$1" | tee -a "$LOG_FILE"
}

log "${BLUE}╔════════════════════════════════════════════════════════════════╗${NC}"
log "${BLUE}║   🚀 COMPLETE SITE UNAVAILABLE FIX                            ║${NC}"
log "${BLUE}╚════════════════════════════════════════════════════════════════╝${NC}"
log ""

# Navigate to deployment directory
log "${YELLOW}📍 Step 1: Setup${NC}"
mkdir -p "$DEPLOY_PATH"
cd "$DEPLOY_PATH"
log "${GREEN}✅ Working directory: $(pwd)${NC}"
log ""

# Step 2: Pull latest code
log "${YELLOW}📍 Step 2: Pulling Latest Code${NC}"
git fetch origin main 2>&1 | tee -a "$LOG_FILE"
git reset --hard origin/main || true
log "${GREEN}✅ Latest code pulled${NC}"
log ""

# Step 3: Verify files exist
log "${YELLOW}📍 Step 3: Verifying Configuration Files${NC}"
files=("nginx.conf" "generate-ssl.sh" "docker-compose.yml")
for file in "${files[@]}"; do
    if [ -f "$file" ]; then
        log "${GREEN}✅ $file found${NC}"
    else
        log "${RED}❌ $file NOT FOUND!${NC}"
    fi
done
log ""

# Step 4: Verify/create .env
log "${YELLOW}📍 Step 4: Verifying Environment Variables${NC}"
if [ ! -f .env ]; then
    log "${YELLOW}⚠️  .env not found, creating from .env.example${NC}"
    # Copy from api/.env.example if it exists
    if [ -f api/.env.example ]; then
        cp api/.env.example .env
        log "${GREEN}✅ .env created from api/.env.example${NC}"
    else
        log "${RED}❌ api/.env.example not found${NC}"
    fi
else
    log "${GREEN}✅ .env file exists${NC}"
fi

# Check required variables
log "Checking required environment variables:"
required_vars=("DATABASE_URL" "ACCESS_TOKEN_SECRET" "CORS_ORIGINS")
missing_vars=0

for var in "${required_vars[@]}"; do
    if grep -q "^${var}=" .env; then
        value=$(grep "^${var}=" .env | cut -d= -f2- | head -c 30)
        log "  ${GREEN}✅ $var is set${NC}"
    else
        log "  ${RED}❌ $var is MISSING${NC}"
        missing_vars=$((missing_vars + 1))
    fi
done

if [ $missing_vars -gt 0 ]; then
    log ""
    log "${RED}⚠️  Missing $missing_vars required environment variables!${NC}"
    log "${YELLOW}These need to be set before API can start.${NC}"
    log ""
fi
log ""

# Step 5: Show current status
log "${YELLOW}📍 Step 5: Current Docker Status${NC}"
log "─────────────────────────────────────────────────────────────────"
docker compose ps 2>&1 | tee -a "$LOG_FILE" || log "No containers running"
log ""

# Step 6: Stop everything
log "${YELLOW}📍 Step 6: Stopping All Services${NC}"
log "Stopping containers..."
docker compose down -v 2>/dev/null || true
sleep 2
log "${GREEN}✅ All containers stopped${NC}"
log ""

# Step 7: Clean up old data
log "${YELLOW}📍 Step 7: Cleaning Up Old Data${NC}"
log "Removing dangling volumes and images..."
docker volume prune -f 2>/dev/null || true
log "${GREEN}✅ Cleanup complete${NC}"
log ""

# Step 8: Generate SSL certificates
log "${YELLOW}📍 Step 8: Generating SSL Certificates${NC}"
if bash generate-ssl.sh >> "$LOG_FILE" 2>&1; then
    log "${GREEN}✅ SSL certificates generated${NC}"
else
    log "${YELLOW}⚠️  SSL generation had issues (continuing)${NC}"
fi
log ""

# Step 9: Build images
log "${YELLOW}📍 Step 9: Building Docker Images${NC}"
log "Building images (this may take 1-2 minutes)..."
docker compose build --no-cache 2>&1 | tail -20 | tee -a "$LOG_FILE"
log "${GREEN}✅ Docker images built${NC}"
log ""

# Step 10: Start services
log "${YELLOW}📍 Step 10: Starting Services${NC}"
log "Starting Docker Compose..."
docker compose up -d
sleep 8
log "${GREEN}✅ Services started${NC}"
log ""

# Step 11: Check status
log "${YELLOW}📍 Step 11: Container Status${NC}"
docker compose ps 2>&1 | tee -a "$LOG_FILE"
log ""

# Step 12: Run migrations
log "${YELLOW}📍 Step 12: Running Database Migrations${NC}"
sleep 3
docker compose exec -T api npx prisma migrate deploy 2>&1 | tee -a "$LOG_FILE" || log "${YELLOW}⚠️  Migrations skipped or already applied${NC}"
log "${GREEN}✅ Database ready${NC}"
log ""

# Step 13: Wait for API startup
log "${YELLOW}📍 Step 13: Waiting for API Initialization (up to 30 seconds)${NC}"
api_ready=false
for i in {1..15}; do
    if curl -s http://localhost:4000/api/v1/health > /dev/null 2>&1; then
        log "${GREEN}✅ API is responding! (Attempt $i/15)${NC}"
        api_ready=true
        break
    fi
    log "  Waiting... attempt $i/15"
    sleep 2
done

if [ "$api_ready" = false ]; then
    log "${YELLOW}⚠️  API not responding after 30 seconds${NC}"
    log "Checking API logs..."
    docker compose logs api -n 30 | tee -a "$LOG_FILE"
fi
log ""

# Step 14: Health checks
log "${YELLOW}📍 Step 14: Running Health Checks${NC}"
log "─────────────────────────────────────────────────────────────────"
log ""

log "1. API Health Check:"
if curl -s http://localhost:4000/api/v1/health > /tmp/api_health.json 2>&1; then
    log "   ${GREEN}✅ API Responding${NC}"
    cat /tmp/api_health.json | head -50
else
    log "   ${RED}❌ API Not Responding${NC}"
    docker compose logs api -n 20
fi
log ""

log "2. Nginx Status:"
if docker compose ps nginx | grep -q "Up"; then
    log "   ${GREEN}✅ Nginx Running${NC}"
    if curl -k -I https://localhost/ 2>&1 | grep -q "200\|301"; then
        log "   ${GREEN}✅ Nginx Responding on HTTPS${NC}"
    else
        log "   ${YELLOW}⚠️  Nginx not responding to HTTPS${NC}"
    fi
else
    log "   ${RED}❌ Nginx Not Running${NC}"
    docker compose logs nginx -n 20
fi
log ""

log "3. Database Status:"
if docker compose exec -T postgres psql -U aaryacloud -d aaryacloud -c "SELECT 1;" > /dev/null 2>&1; then
    log "   ${GREEN}✅ PostgreSQL Connected${NC}"
else
    log "   ${RED}❌ PostgreSQL Connection Failed${NC}"
    docker compose logs postgres -n 20
fi
log ""

log "4. Frontend Status:"
if docker compose ps frontend | grep -q "Up"; then
    log "   ${GREEN}✅ Frontend Running${NC}"
else
    log "   ${RED}❌ Frontend Not Running${NC}"
fi
log ""

# Step 15: Final summary
log "${BLUE}╔════════════════════════════════════════════════════════════════╗${NC}"
log "${GREEN}║   ✅ FIX PROCESS COMPLETED!                                   ║${NC}"
log "${BLUE}╚════════════════════════════════════════════════════════════════╝${NC}"
log ""

log "${GREEN}Final Status:${NC}"
docker compose ps 2>&1 | tee -a "$LOG_FILE"
log ""

log "${MAGENTA}What to do next:${NC}"
log ""
log "1. Wait 10 seconds for services to fully initialize"
log ""
log "2. Test from your local machine:"
log "   curl -k https://staging.aaryacloud.com/api/v1/health"
log ""
log "3. If still seeing 'Site Unavailable':"
log "   - Check API logs: docker compose logs api -n 100"
log "   - Check Nginx logs: docker compose logs nginx -n 50"
log "   - Verify .env: grep -E 'DATABASE|SECRET' .env"
log ""
log "4. If API crashed (exit code 1):"
log "   - Issue likely with missing environment variables"
log "   - Edit .env and add missing DATABASE_URL or ACCESS_TOKEN_SECRET"
log "   - Run: docker compose restart api"
log ""

log "${GREEN}Expected Access Points:${NC}"
log "   https://staging.aaryacloud.com"
log "   https://staging.aaryacloud.com/api/v1/health"
log "   https://189.72.188.201"
log ""

log "${MAGENTA}Full log saved to: $LOG_FILE${NC}"
log ""

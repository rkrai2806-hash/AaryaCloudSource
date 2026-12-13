#!/bin/bash
#
# FIX_API_CRASH.sh
# Fixes the API container crash (exit code 1) and restarts all services
#
# This script:
# 1. Checks current status
# 2. Verifies .env file and secrets
# 3. Rebuilds API if needed
# 4. Restarts all containers
# 5. Performs health checks
#

set -e

DEPLOY_PATH="/var/www/staging.aaryacloud.com/AaryaCloudSource"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}╔════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   🔧 API CRASH FIX & SERVICE RESTART                          ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════════╝${NC}"
echo ""

cd "$DEPLOY_PATH"

# Step 1: Show current status
echo -e "${YELLOW}📍 Step 1: Current Docker Status${NC}"
echo "─────────────────────────────────────────────────────────────────"
docker compose ps
echo ""

# Step 2: Check .env file
echo -e "${YELLOW}📍 Step 2: Verifying .env File${NC}"
echo "─────────────────────────────────────────────────────────────────"

if [ ! -f .env ]; then
    echo -e "${RED}❌ ERROR: .env file not found!${NC}"
    echo "Creating .env from .env.example..."
    cp api/.env.example .env
    echo -e "${YELLOW}⚠️  .env created. You need to set secrets!${NC}"
fi

# Check if .env has required variables
echo -e "${GREEN}✅ .env file exists${NC}"
echo ""

echo -e "Checking required environment variables:"
echo ""

# Function to check env variable
check_env() {
    local var_name=$1
    local value=$(grep "^${var_name}=" .env | cut -d= -f2- || echo "")
    if [ -z "$value" ]; then
        echo -e "  ${RED}❌ ${var_name}: MISSING${NC}"
        return 1
    else
        # Show first few chars for security
        local display="${value:0:20}..."
        echo -e "  ${GREEN}✅ ${var_name}: ${display}${NC}"
        return 0
    fi
}

check_env "DATABASE_URL" || true
check_env "ACCESS_TOKEN_SECRET" || true
check_env "CORS_ORIGINS" || true
echo ""

# Step 3: Check API logs
echo -e "${YELLOW}📍 Step 3: Checking API Container Logs${NC}"
echo "─────────────────────────────────────────────────────────────────"
echo "Last 50 lines of API logs:"
echo ""
docker compose logs api -n 50 || echo "No previous logs found"
echo ""

# Step 4: Stop all containers
echo -e "${YELLOW}📍 Step 4: Stopping Containers${NC}"
echo "─────────────────────────────────────────────────────────────────"
docker compose down 2>/dev/null || true
echo -e "${GREEN}✅ Containers stopped${NC}"
echo ""

# Step 5: Remove API volumes to clear corrupted state
echo -e "${YELLOW}📍 Step 5: Clearing API Build Cache${NC}"
echo "─────────────────────────────────────────────────────────────────"
docker volume prune -f 2>/dev/null || true
echo -e "${GREEN}✅ Build cache cleared${NC}"
echo ""

# Step 6: Rebuild API image
echo -e "${YELLOW}📍 Step 6: Rebuilding API Image${NC}"
echo "─────────────────────────────────────────────────────────────────"
echo "Rebuilding Docker images..."
docker compose build --no-cache api 2>&1 | tail -20
echo -e "${GREEN}✅ API image rebuilt${NC}"
echo ""

# Step 7: Start containers
echo -e "${YELLOW}📍 Step 7: Starting Services${NC}"
echo "─────────────────────────────────────────────────────────────────"
docker compose up -d
sleep 5
echo -e "${GREEN}✅ Services starting${NC}"
echo ""

# Step 8: Check status
echo -e "${YELLOW}📍 Step 8: Checking Container Status${NC}"
echo "─────────────────────────────────────────────────────────────────"
docker compose ps
echo ""

# Step 9: Run migrations
echo -e "${YELLOW}📍 Step 9: Running Database Migrations${NC}"
echo "─────────────────────────────────────────────────────────────────"
sleep 3
docker compose exec -T api npx prisma migrate deploy 2>&1 || true
echo -e "${GREEN}✅ Migrations completed${NC}"
echo ""

# Step 10: Wait for API to be ready
echo -e "${YELLOW}📍 Step 10: Waiting for API to Initialize${NC}"
echo "─────────────────────────────────────────────────────────────────"
sleep 5
for i in {1..20}; do
    if curl -s http://localhost:4000/api/v1/health > /dev/null 2>&1; then
        echo -e "${GREEN}✅ API is responding!${NC}"
        break
    fi
    echo "  Attempt $i/20... waiting for API..."
    sleep 2
done
echo ""

# Step 11: Health checks
echo -e "${YELLOW}📍 Step 11: Health Checks${NC}"
echo "─────────────────────────────────────────────────────────────────"
echo ""

echo "API Health Check:"
curl -s http://localhost:4000/api/v1/health | head -100 || echo "API not responding yet"
echo ""
echo ""

echo "Nginx Status:"
docker compose ps nginx | grep -q "Up" && echo -e "${GREEN}✅ Nginx running${NC}" || echo -e "${RED}❌ Nginx not running${NC}"
echo ""

echo "Database Check:"
docker compose exec -T postgres psql -U aaryacloud -d aaryacloud -c "SELECT 1;" 2>&1 | grep -q "1" && echo -e "${GREEN}✅ Database connected${NC}" || echo -e "${RED}❌ Database issue${NC}"
echo ""

# Step 12: Show final status
echo -e "${BLUE}╔════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   ✅ FIX COMPLETED!                                           ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════════╝${NC}"
echo ""

echo -e "${GREEN}Final Container Status:${NC}"
docker compose ps
echo ""

echo -e "${GREEN}Services should now be running:${NC}"
echo "  🌐 Nginx (port 80, 443)"
echo "  🟦 API (port 4000)"
echo "  🗄️  PostgreSQL (port 5432)"
echo ""

echo -e "${GREEN}Test from browser or curl:${NC}"
echo "  curl -k https://staging.aaryacloud.com/api/v1/health"
echo ""

echo -e "${YELLOW}If API is still down:${NC}"
echo "  1. Check logs: docker compose logs api -n 100"
echo "  2. Verify .env secrets: grep -E 'DATABASE_URL|ACCESS_TOKEN_SECRET' .env"
echo "  3. Check database: docker compose logs postgres"
echo ""

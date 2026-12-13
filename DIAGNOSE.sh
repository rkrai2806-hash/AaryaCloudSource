#!/bin/bash
#
# DIAGNOSE.sh
# Quick diagnostic to identify why services are failing
#

DEPLOY_PATH="/var/www/staging.aaryacloud.com/AaryaCloudSource"
cd "$DEPLOY_PATH"

echo "════════════════════════════════════════════════════════════════"
echo "                   🔍 DIAGNOSTIC REPORT"
echo "════════════════════════════════════════════════════════════════"
echo ""

echo "1. DOCKER STATUS"
echo "─────────────────────────────────────────────────────────────────"
docker compose ps
echo ""

echo "2. API CONTAINER DETAILS"
echo "─────────────────────────────────────────────────────────────────"
docker compose exec -T api echo "API is running" 2>&1 || echo "API container not running or not responding"
echo ""

echo "3. LAST 50 LINES OF API LOGS"
echo "─────────────────────────────────────────────────────────────────"
docker compose logs api -n 50
echo ""

echo "4. ENVIRONMENT VARIABLES CHECK"
echo "─────────────────────────────────────────────────────────────────"
echo "DATABASE_URL:"
grep "^DATABASE_URL=" .env | head -c 50
echo ""
echo "ACCESS_TOKEN_SECRET:"
grep "^ACCESS_TOKEN_SECRET=" .env | head -c 50
echo ""
echo "CORS_ORIGINS:"
grep "^CORS_ORIGINS=" .env
echo ""

echo "5. DATABASE CONNECTION TEST"
echo "─────────────────────────────────────────────────────────────────"
docker compose exec -T postgres psql -U aaryacloud -d aaryacloud -c "SELECT NOW();" 2>&1 || echo "Database not accessible"
echo ""

echo "6. NGINX CONTAINER STATUS"
echo "─────────────────────────────────────────────────────────────────"
docker compose logs nginx -n 50 || echo "Nginx logs not available"
echo ""

echo "7. PORT CHECK"
echo "─────────────────────────────────────────────────────────────────"
echo "Port 80 (HTTP):"
netstat -tlnp 2>/dev/null | grep ":80 " || echo "Port 80 not listening"
echo "Port 443 (HTTPS):"
netstat -tlnp 2>/dev/null | grep ":443 " || echo "Port 443 not listening"
echo "Port 4000 (API):"
netstat -tlnp 2>/dev/null | grep ":4000 " || echo "Port 4000 not listening"
echo "Port 5432 (DB):"
netstat -tlnp 2>/dev/null | grep ":5432 " || echo "Port 5432 not listening"
echo ""

echo "8. DOCKER EVENTS (LAST 10)"
echo "─────────────────────────────────────────────────────────────────"
docker events --filter type=container --format '{{json .}}' 2>/dev/null | tail -10 || echo "Docker events unavailable"
echo ""

echo "9. CONTAINER RESOURCE USAGE"
echo "─────────────────────────────────────────────────────────────────"
docker stats --no-stream 2>/dev/null || echo "Stats unavailable"
echo ""

echo "════════════════════════════════════════════════════════════════"
echo "                    END OF REPORT"
echo "════════════════════════════════════════════════════════════════"

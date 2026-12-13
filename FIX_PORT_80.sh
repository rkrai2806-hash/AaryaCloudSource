#!/bin/bash
set -e

echo "================================"
echo "FIXING PORT 80 CONFLICT"
echo "================================"
echo ""

# Step 1: Stop all containers
echo "Step 1: Stopping all containers..."
docker-compose down -v || true
sleep 2

# Step 2: Kill any process using port 80
echo ""
echo "Step 2: Finding process using port 80..."
PID=lsof -ti tcp:80 || true
if [ ! -z "30788" ]; then
    echo "Found process 30788 using port 80. Killing it..."
    kill -9 30788 || true
    sleep 2
else
    echo "No process found on port 80"
fi

# Step 3: Remove dangling containers
echo ""
echo "Step 3: Removing dangling containers..."
docker container prune -f || true

# Step 4: Check port 80 is free
echo ""
echo "Step 4: Verifying port 80 is free..."
if lsof -Pi :80 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo "⚠️  Port 80 is still in use!"
    lsof -Pi :80 -sTCP:LISTEN
    exit 1
else
    echo "✅ Port 80 is now free"
fi

echo ""
echo "✅ Port conflict resolved!"
echo "Now run: bash COMPLETE_FIX.sh"

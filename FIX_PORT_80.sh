#!/bin/bash
set -e

echo "================================"
echo "FIXING PORT 80 CONFLICT"
echo "================================"
echo ""

# Step 1: Stop all containers
echo "Step 1: Stopping all containers..."
docker-compose down -v || true
sleep 3

# Step 2: Kill any process using port 80
echo ""
echo "Step 2: Finding process using port 80..."
PID=$(lsof -ti tcp:80 2>/dev/null) || true
if [ ! -z "$PID" ]; then
    echo "Found process $PID using port 80. Killing it..."
    kill -9 $PID 2>/dev/null || true
    sleep 2
else
    echo "No process found on port 80"
fi

# Step 3: Remove dangling containers and networks
echo ""
echo "Step 3: Cleaning up Docker resources..."
docker container prune -f 2>/dev/null || true
docker network prune -f 2>/dev/null || true

# Step 4: Check port 80 is free
echo ""
echo "Step 4: Verifying port 80 is free..."
if lsof -Pi :80 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo "⚠️  Port 80 is still in use. Details:"
    lsof -Pi :80 -sTCP:LISTEN || true
    echo ""
    echo "Forcing harder cleanup..."
    docker-compose down -v --remove-orphans 2>/dev/null || true
    docker system prune -f --volumes 2>/dev/null || true
    sleep 3
    
    if lsof -Pi :80 -sTCP:LISTEN -t >/dev/null 2>&1; then
        echo "❌ Port 80 is STILL in use. Manual intervention needed."
        exit 1
    fi
else
    echo "✅ Port 80 is now free"
fi

echo ""
echo "✅ Port conflict resolved!"
echo ""
echo "Next step: bash COMPLETE_FIX.sh"

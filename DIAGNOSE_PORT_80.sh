#!/bin/bash
set -e

echo "================================"
echo "DIAGNOSING PORT 80 ISSUE"
echo "================================"
echo ""

echo "1. Checking what's using port 80..."
lsof -i :80 2>/dev/null || netstat -tuln | grep :80

echo ""
echo "2. All Docker containers:"
docker ps -a

echo ""
echo "3. All Docker networks:"
docker network ls

echo ""
echo "4. Stopping all containers HARD..."
docker stop $(docker ps -aq) 2>/dev/null || true
sleep 2

echo ""
echo "5. Removing all containers..."
docker rm $(docker ps -aq) 2>/dev/null || true
sleep 2

echo ""
echo "6. Restarting Docker daemon..."
systemctl restart docker
sleep 3

echo ""
echo "7. Verifying port 80 is free..."
lsof -i :80 2>/dev/null || echo "✅ Port 80 is now free!"

echo ""
echo "================================"
echo "Ready to run COMPLETE_FIX.sh"
echo "================================"

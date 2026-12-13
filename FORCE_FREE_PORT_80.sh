#!/bin/bash
set -e

echo "================================"
echo "AGGRESSIVE PORT 80 CLEANUP"
echo "================================"
echo ""

echo "Step 1: Show what's using port 80"
echo "-----------------------------------"
(lsof -i :80 2>/dev/null || netstat -tuln | grep :80) && echo "" || echo "(nothing found)"

echo ""
echo "Step 2: Kill ALL Docker containers HARD"
docker kill $(docker ps -aq) 2>/dev/null || true
sleep 1

echo ""
echo "Step 3: Remove ALL Docker containers"
docker rm $(docker ps -aq) --force 2>/dev/null || true
sleep 1

echo ""
echo "Step 4: Remove ALL Docker networks"
docker network rm $(docker network ls -q) 2>/dev/null || true
sleep 1

echo ""
echo "Step 5: Restart Docker daemon"
systemctl stop docker
sleep 2
systemctl start docker
sleep 3

echo ""
echo "Step 6: Check port 80 again"
echo "-----------------------------------"
if lsof -i :80 2>/dev/null | grep -q LISTEN; then
    echo "❌ Port 80 is STILL in use!"
    lsof -i :80
    echo ""
    echo "This might be a system service. Try:"
    echo "  sudo systemctl stop nginx"
    echo "  sudo systemctl stop apache2"
    exit 1
else
    echo "✅ Port 80 is FREE!"
fi

echo ""
echo "✅ Ready for deployment!"
echo "================================"
echo "Next: bash COMPLETE_FIX.sh"
echo "================================"

#!/bin/bash
set -e

echo "================================"
echo "CLEARING PORT 80 & RESTARTING"
echo "================================"
echo ""

echo "Finding and stopping ALL processes using port 80..."
while lsof -Pi :80 -sTCP:LISTEN -t >/dev/null 2>&1; do
    PID=$(lsof -Pi :80 -sTCP:LISTEN -t 2>/dev/null | head -1) || true
    if [ ! -z "$PID" ]; then
        echo "Killing PID $PID..."
        kill -9 $PID 2>/dev/null || true
    fi
done

echo ""
echo "Stopping all Docker containers..."
docker stop $(docker ps -aq) 2>/dev/null || true
sleep 2

echo ""
echo "Removing all Docker containers..."
docker rm $(docker ps -aq) --force 2>/dev/null || true
sleep 2

echo ""
echo "Cleaning Docker resources..."
docker system prune -f --volumes 2>/dev/null || true
sleep 2

echo ""
echo "Restarting Docker daemon..."
systemctl restart docker
sleep 3

echo ""
echo "✅ Port 80 is now clear!"
echo "Starting Docker Compose..."
docker compose up -d

echo ""
echo "✅ Done!"
docker compose ps

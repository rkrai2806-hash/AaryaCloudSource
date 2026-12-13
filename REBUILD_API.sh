#!/bin/bash
set -e

echo "================================"
echo "REBUILDING API WITH FIX"
echo "================================"
echo ""

echo "Step 1: Pull latest code..."
git pull origin main

echo ""
echo "Step 2: Stop all containers..."
docker compose down

echo ""
echo "Step 3: Rebuild API image (no cache)..."
docker compose build --no-cache api

echo ""
echo "Step 4: Start services..."
docker compose up -d

echo ""
echo "Step 5: Wait for API to start..."
sleep 5

echo ""
echo "Step 6: Check API logs..."
docker compose logs api -n 50

echo ""
echo "Step 7: Test API..."
sleep 2
docker compose exec -T api curl -s http://localhost:4000/api/v1/health || echo "API still starting..."

echo ""
echo "✅ Done! Check logs above for errors."

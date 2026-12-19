#!/bin/bash
set -e

echo "================================"
echo "CHECKING API STATUS"
echo "================================"
echo ""

echo "Docker containers status:"
docker compose ps

echo ""
echo "API container logs (last 100 lines):"
docker compose logs api -n 100

echo ""
echo "Checking if API is responding on port 4000..."
docker compose exec -T api curl -s http://localhost:4000/api/v1/health || echo "API not responding"

echo ""
echo "Network check:"
docker network inspect aaryacloudsource_default | grep -A 20 "Containers"

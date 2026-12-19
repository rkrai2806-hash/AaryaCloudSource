#!/bin/bash
set -e

echo "================================"
echo "QUICK STATUS CHECK"
echo "================================"
echo ""

echo "1. Docker containers:"
docker compose ps

echo ""
echo "2. Port 80/443 usage:"
netstat -tuln | grep -E ':80|:443' || echo "No services on 80/443"

echo ""
echo "3. API logs (last 50 lines):"
docker compose logs api -n 50

echo ""
echo "4. Nginx logs (last 30 lines):"
docker compose logs nginx -n 30 2>/dev/null || echo "No nginx logs"

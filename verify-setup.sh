#!/bin/bash

# Verification script for Market Data Platform
# This script checks if all services are running correctly

echo "=========================================="
echo "Market Data Platform - Setup Verification"
echo "=========================================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Docker is running
echo "Checking Docker..."
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}✗ Docker is not running${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Docker is running${NC}"
echo ""

# Check if containers are running
echo "Checking containers..."
containers=("market_data_db" "market_data_backend" "market_data_frontend")
all_running=true

for container in "${containers[@]}"; do
    if docker ps --format '{{.Names}}' | grep -q "^${container}$"; then
        echo -e "${GREEN}✓ ${container} is running${NC}"
    else
        echo -e "${RED}✗ ${container} is not running${NC}"
        all_running=false
    fi
done

if [ "$all_running" = false ]; then
    echo ""
    echo -e "${YELLOW}Some containers are not running. Start them with:${NC}"
    echo "  docker-compose up -d"
    exit 1
fi
echo ""

# Check backend health
echo "Checking backend health..."
if curl -s http://localhost:4000/health > /dev/null; then
    echo -e "${GREEN}✓ Backend is responding${NC}"
else
    echo -e "${RED}✗ Backend is not responding${NC}"
    exit 1
fi
echo ""

# Check frontend
echo "Checking frontend..."
if curl -s http://localhost:3000 > /dev/null; then
    echo -e "${GREEN}✓ Frontend is responding${NC}"
else
    echo -e "${RED}✗ Frontend is not responding${NC}"
    exit 1
fi
echo ""

# Check database connection
echo "Checking database..."
if docker exec market_data_db pg_isready -U postgres > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Database is ready${NC}"
else
    echo -e "${RED}✗ Database is not ready${NC}"
    exit 1
fi
echo ""

# Test API endpoint
echo "Testing API endpoint..."
response=$(curl -s http://localhost:4000/api/assets)
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ API endpoint is working${NC}"
    echo "Response: $response"
else
    echo -e "${RED}✗ API endpoint is not working${NC}"
    exit 1
fi
echo ""

echo "=========================================="
echo -e "${GREEN}All checks passed!${NC}"
echo "=========================================="
echo ""
echo "Access the application at:"
echo "  Frontend: http://localhost:3000"
echo "  Backend API: http://localhost:4000/api"
echo "  WebSocket: ws://localhost:4000/ws"
echo ""

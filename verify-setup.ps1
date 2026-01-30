# PowerShell verification script for Market Data Platform
# This script checks if all services are running correctly

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Market Data Platform - Setup Verification" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Check if Docker is running
Write-Host "Checking Docker..." -ForegroundColor Yellow
try {
    docker info | Out-Null
    Write-Host "✓ Docker is running" -ForegroundColor Green
} catch {
    Write-Host "✗ Docker is not running" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Check if containers are running
Write-Host "Checking containers..." -ForegroundColor Yellow
$containers = @("market_data_db", "market_data_backend", "market_data_frontend")
$allRunning = $true

foreach ($container in $containers) {
    $running = docker ps --format '{{.Names}}' | Select-String -Pattern "^${container}$"
    if ($running) {
        Write-Host "✓ $container is running" -ForegroundColor Green
    } else {
        Write-Host "✗ $container is not running" -ForegroundColor Red
        $allRunning = $false
    }
}

if (-not $allRunning) {
    Write-Host ""
    Write-Host "Some containers are not running. Start them with:" -ForegroundColor Yellow
    Write-Host "  docker-compose up -d" -ForegroundColor Yellow
    exit 1
}
Write-Host ""

# Check backend health
Write-Host "Checking backend health..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:4000/health" -UseBasicParsing -TimeoutSec 5
    Write-Host "✓ Backend is responding" -ForegroundColor Green
} catch {
    Write-Host "✗ Backend is not responding" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Check frontend
Write-Host "Checking frontend..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -TimeoutSec 5
    Write-Host "✓ Frontend is responding" -ForegroundColor Green
} catch {
    Write-Host "✗ Frontend is not responding" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Check database connection
Write-Host "Checking database..." -ForegroundColor Yellow
try {
    docker exec market_data_db pg_isready -U postgres | Out-Null
    Write-Host "✓ Database is ready" -ForegroundColor Green
} catch {
    Write-Host "✗ Database is not ready" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Test API endpoint
Write-Host "Testing API endpoint..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "http://localhost:4000/api/assets" -Method Get
    Write-Host "✓ API endpoint is working" -ForegroundColor Green
    Write-Host "Response: $($response | ConvertTo-Json -Depth 2)" -ForegroundColor Gray
} catch {
    Write-Host "✗ API endpoint is not working" -ForegroundColor Red
    exit 1
}
Write-Host ""

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "All checks passed!" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Access the application at:" -ForegroundColor Yellow
Write-Host "  Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "  Backend API: http://localhost:4000/api" -ForegroundColor White
Write-Host "  WebSocket: ws://localhost:4000/ws" -ForegroundColor White
Write-Host ""

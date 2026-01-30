# Quick Start Guide

## Running with Docker (Recommended)

1. **Start all services:**
   ```bash
   docker-compose up --build
   ```

2. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:4000/api
   - WebSocket: ws://localhost:4000/ws

3. **Stop services:**
   ```bash
   docker-compose down
   ```

## What to Expect

1. The database will be initialized automatically
2. The backend will start and begin ingesting data
3. The frontend will be available at http://localhost:3000
4. Add assets using the form to start tracking prices
5. Prices update every 2 seconds in real-time via WebSocket

## Testing the System

1. **Add an asset:**
   - Use the form to add a symbol (e.g., "AAPL", "BTC", "TSLA")
   - Optionally add a name

2. **Watch real-time updates:**
   - Prices update automatically every 2 seconds
   - The connection indicator shows WebSocket status
   - Each asset card displays the latest price and timestamp

3. **Test API endpoints:**
   ```bash
   # Get all assets
   curl http://localhost:4000/api/assets
   
   # Create an asset
   curl -X POST http://localhost:4000/api/assets \
     -H "Content-Type: application/json" \
     -d '{"symbol": "MSFT", "name": "Microsoft"}'
   
   # Delete an asset
   curl -X DELETE http://localhost:4000/api/assets/1
   ```

## Troubleshooting

- **Database connection errors**: Wait a few seconds for PostgreSQL to fully start
- **WebSocket not connecting**: Check browser console for errors
- **Port conflicts**: Ensure ports 3000, 4000, and 5432 are available

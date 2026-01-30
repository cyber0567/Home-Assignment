# Real-Time Market Data Platform

A real-time market data platform that simulates ingesting continuously updating asset prices, persists them in a centralized data store, and delivers updates to clients in real time.

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup & Run Instructions](#setup--run-instructions)
- [API Documentation](#api-documentation)
- [Tradeoffs & Design Decisions](#tradeoffs--design-decisions)
- [Future Improvements](#future-improvements)

## Overview

This system demonstrates a production-ready architecture for real-time market data delivery with:

- **Continuous Data Ingestion**: Independent service that continuously generates and persists price data
- **Centralized Data Store**: PostgreSQL database as the single source of truth
- **Real-Time Delivery**: WebSocket-based streaming for live price updates
- **RESTful API**: Asset management endpoints
- **Modern Frontend**: React application with real-time price visualization

## Architecture

### System Architecture Diagram

See [ARCHITECTURE.md](./ARCHITECTURE.md) for a detailed architecture diagram.

### High-Level Flow

```
Data Ingestion Service → PostgreSQL → WebSocket Server → Frontend Clients
                              ↓
                         REST API
```

### Component Breakdown

1. **Data Ingestion Service**: Runs independently, generates price updates every 2 seconds for all tracked assets, persists to database
2. **PostgreSQL Database**: Centralized data store with optimized indexes for time-series queries
3. **Express Backend**: REST API for asset management + WebSocket server for real-time updates
4. **React Frontend**: Displays assets, receives real-time updates via WebSocket

## Tech Stack

### Backend
- **Runtime**: Node.js 20
- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL 16
- **Real-Time**: WebSocket (ws library)
- **Validation**: Zod

### Frontend
- **Framework**: React 18
- **Build Tool**: Vite
- **HTTP Client**: Axios
- **Styling**: CSS Modules

### Infrastructure
- **Containerization**: Docker & Docker Compose
- **Web Server**: Nginx (for frontend)

## Project Structure

```
.
├── backend/
│   ├── src/
│   │   ├── db/
│   │   │   ├── connection.ts          # Database connection pool
│   │   │   ├── migrate.ts             # Migration runner
│   │   │   ├── schema.sql             # Database schema
│   │   │   └── repositories/          # Data access layer
│   │   │       ├── AssetRepository.ts
│   │   │       └── PriceRepository.ts
│   │   ├── services/                  # Business logic layer
│   │   │   ├── AssetService.ts
│   │   │   └── DataIngestionService.ts
│   │   ├── controllers/              # Request handlers
│   │   │   └── AssetController.ts
│   │   ├── routes/                    # API routes
│   │   │   └── assetRoutes.ts
│   │   ├── websocket/                 # WebSocket server
│   │   │   └── WebSocketServer.ts
│   │   ├── types/                     # TypeScript types
│   │   │   └── index.ts
│   │   ├── app.ts                     # Express app setup
│   │   └── index.ts                   # Server entry point
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AssetForm.tsx
│   │   │   └── AssetList.tsx
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docker-compose.yml
└── README.md
```

## Setup & Run Instructions

> **Windows Users**: See [WINDOWS_SETUP.md](./WINDOWS_SETUP.md) for detailed Windows-specific installation instructions.

### Prerequisites

- Docker and Docker Compose installed
- Git (for cloning the repository)

### Quick Start

1. **Clone the repository** (if applicable)
   ```bash
   git clone <repository-url>
   cd HomeAssignment
   ```

2. **Start all services with Docker Compose**
   ```bash
   docker-compose up --build
   ```

   This will:
   - Start PostgreSQL database
   - Build and start the backend service (runs migrations automatically)
   - Build and start the frontend service
   - Make everything accessible at:
     - Frontend: http://localhost:3000
     - Backend API: http://localhost:4000
     - WebSocket: ws://localhost:4000/ws

3. **Access the application**
   - Open http://localhost:3000 in your browser
   - Add assets using the form
   - Watch real-time price updates

### Development Setup (Local)

If you prefer to run locally without Docker:

#### Backend

```bash
cd backend
npm install
npm run migrate  # Run database migrations
npm run dev      # Start dev server
```

#### Frontend

```bash
cd frontend
npm install
npm run dev      # Start dev server
```

**Note**: You'll need a local PostgreSQL instance running for this approach.

### Stopping the Services

```bash
docker-compose down
```

To remove volumes (database data):
```bash
docker-compose down -v
```

## API Documentation

### Base URL
```
http://localhost:4000/api
```

### Endpoints

#### GET /api/assets
Get all tracked assets with their latest prices.

**Response:**
```json
[
  {
    "id": 1,
    "symbol": "AAPL",
    "name": "Apple Inc.",
    "latest_price": 175.50,
    "latest_price_timestamp": "2026-01-27T10:30:00Z",
    "created_at": "2026-01-27T09:00:00Z",
    "updated_at": "2026-01-27T09:00:00Z"
  }
]
```

#### GET /api/assets/:id
Get a specific asset by ID.

#### POST /api/assets
Create a new tracked asset.

**Request Body:**
```json
{
  "symbol": "BTC",
  "name": "Bitcoin"  // optional
}
```

**Response:** Created asset object

#### DELETE /api/assets/:id
Remove a tracked asset (and all its price history).

**Response:** 204 No Content

### WebSocket API

**Connection:** `ws://localhost:4000/ws`

**Message Format:**
```json
{
  "type": "price_update",
  "data": {
    "symbol": "AAPL",
    "price": 175.50,
    "timestamp": "2026-01-27T10:30:00Z"
  }
}
```

## Tradeoffs & Design Decisions

### What Was Implemented

1. **Layered Architecture**: Clear separation between routes, controllers, services, and repositories
2. **Repository Pattern**: Data access abstraction for testability and maintainability
3. **WebSocket Real-Time Delivery**: Efficient bidirectional communication
4. **Database Indexing**: Optimized indexes for time-series queries (latest price per asset)
5. **Type Safety**: Full TypeScript coverage
6. **Dockerization**: Complete containerization for easy deployment
7. **Error Handling**: Proper error handling and validation

### What Was Simplified (Due to Time Constraints)

1. **Authentication/Authorization**: No user authentication - all endpoints are public
2. **Rate Limiting**: No rate limiting on API endpoints
3. **Caching**: No Redis or caching layer (direct database queries)
4. **Monitoring/Observability**: No structured logging, metrics, or tracing
5. **Data Source**: Price data is randomly generated rather than from a real API
6. **Historical Data API**: No endpoint to fetch historical price data (though schema supports it)
7. **Pagination**: Asset list endpoint doesn't paginate (assumes small dataset)
8. **WebSocket Reconnection**: Frontend has basic reconnection but no exponential backoff
9. **Database Migrations**: Simple SQL file execution rather than a migration framework
10. **Testing**: No unit or integration tests

### Architectural Decisions

1. **WebSocket over SSE**: Chosen for bidirectional capability and better performance, though SSE would also work
2. **PostgreSQL**: Relational database chosen for ACID guarantees and complex queries
3. **Single Database**: No read replicas or sharding (simplified for timebox)
4. **Synchronous Ingestion**: Data ingestion writes directly to DB (no message queue)
5. **In-Memory Client Tracking**: WebSocket clients tracked in memory (not scalable across instances)
6. **Polling-Free Design**: Clients never poll - all updates pushed via WebSocket

## Future Improvements

### Scalability

1. **Horizontal Scaling**:
   - Use Redis Pub/Sub for WebSocket message distribution across instances
   - Implement database read replicas for read-heavy workloads
   - Add load balancer with sticky sessions for WebSocket connections

2. **Data Ingestion**:
   - Replace random generation with real market data API integration
   - Implement message queue (Kafka/RabbitMQ) for decoupled ingestion
   - Batch writes for better database performance

3. **Caching Layer**:
   - Add Redis for caching latest prices
   - Implement cache invalidation strategy
   - Cache frequently accessed asset metadata

### Reliability

1. **Observability**:
   - Structured logging (Winston/Pino)
   - Metrics collection (Prometheus)
   - Distributed tracing (Jaeger)
   - Health check endpoints with dependencies

2. **Error Handling**:
   - Retry logic with exponential backoff
   - Circuit breakers for external services
   - Dead letter queues for failed messages

3. **Database**:
   - Implement proper migration framework (e.g., Knex.js, TypeORM migrations)
   - Add database connection pooling tuning
   - Implement data retention policies for old price data

### Features

1. **API Enhancements**:
   - Pagination for asset list
   - Historical price data endpoints
   - Price aggregation endpoints (OHLCV)
   - Search and filtering

2. **Frontend**:
   - Price charts/graphs
   - Price alerts/notifications
   - Asset favorites
   - Dark mode

3. **Security**:
   - Authentication (JWT)
   - Authorization (RBAC)
   - Rate limiting
   - Input sanitization
   - CORS configuration

### Performance

1. **Database Optimization**:
   - Partition price_data table by time
   - Implement materialized views for common queries
   - Query optimization and explain plans

2. **Frontend**:
   - Virtual scrolling for large asset lists
   - Code splitting
   - Service worker for offline support

## Architecture Diagram

See [ARCHITECTURE.md](./ARCHITECTURE.md) for a detailed scalable architecture diagram.

## License

This project is a take-home assignment for Truckbase.

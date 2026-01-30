# Architecture Diagram

## Current Implementation Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (React)                        │
│  ┌──────────────┐         ┌──────────────┐                     │
│  │  AssetForm   │         │  AssetList   │                     │
│  └──────────────┘         └──────────────┘                     │
│         │                        │                              │
│         └────────────┬───────────┘                              │
│                      │                                           │
│         ┌────────────▼──────────┐                               │
│         │      App.tsx          │                               │
│         │  - WebSocket Client   │                               │
│         │  - REST API Calls     │                               │
│         └────────────┬──────────┘                               │
└──────────────────────┼──────────────────────────────────────────┘
                       │
                       │ HTTP/REST          WebSocket
                       │                    (ws://)
                       │
┌──────────────────────▼──────────────────────────────────────────┐
│                    Backend (Express + Node.js)                  │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    Express App                           │  │
│  │  ┌──────────────┐              ┌──────────────────────┐ │  │
│  │  │ REST Routes  │              │ WebSocket Server     │ │  │
│  │  │ /api/assets  │              │ /ws                  │ │  │
│  │  └──────┬───────┘              └──────┬───────────────┘ │  │
│  │         │                               │                │  │
│  │  ┌──────▼───────┐              ┌───────▼──────────────┐ │  │
│  │  │ Controllers  │              │ WebSocket Handler    │ │  │
│  │  │              │              │ - Client Management  │ │  │
│  │  └──────┬───────┘              │ - Broadcast Updates  │ │  │
│  │         │                       └──────────────────────┘ │  │
│  └─────────┼────────────────────────────────────────────────┘  │
│            │                                                     │
│  ┌─────────▼─────────────────────────────────────────────────┐  │
│  │                    Services Layer                         │  │
│  │  ┌──────────────────┐    ┌──────────────────────────────┐ │  │
│  │  │ AssetService    │    │ DataIngestionService         │ │  │
│  │  │ - CRUD ops      │    │ - Continuous price updates   │ │  │
│  │  │ - Latest prices │    │ - Runs independently        │ │  │
│  │  └────────┬────────┘    │ - Notifies WebSocket        │ │  │
│  │           │              └───────────┬──────────────────┘ │  │
│  └───────────┼──────────────────────────┼────────────────────┘  │
│              │                          │                       │
│  ┌───────────▼──────────────────────────▼────────────────────┐ │
│  │              Data Access Layer (Repositories)              │ │
│  │  ┌──────────────────┐    ┌──────────────────────────────┐ │ │
│  │  │ AssetRepository  │    │ PriceRepository             │ │ │
│  │  └──────────────────┘    └──────────────────────────────┘ │ │
│  └───────────────────────────┬────────────────────────────────┘ │
└───────────────────────────────┼────────────────────────────────┘
                                │
                                │ SQL Queries
                                │
┌───────────────────────────────▼────────────────────────────────┐
│                    PostgreSQL Database                         │
│  ┌──────────────────┐         ┌──────────────────────────────┐ │
│  │ tracked_assets   │         │ price_data                   │ │
│  │ - id             │         │ - id                         │ │
│  │ - symbol (UK)    │         │ - asset_id (FK)              │ │
│  │ - name           │         │ - price                      │ │
│  │ - timestamps     │         │ - timestamp                  │ │
│  └──────────────────┘         │ - indexes optimized         │ │
│                                └──────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## Idealized Scalable Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          Load Balancer (Nginx/HAProxy)                  │
│                              SSL Termination                             │
└────────────────────┬──────────────────────────────┬─────────────────────┘
                     │                              │
         ┌───────────▼──────────┐      ┌───────────▼──────────┐
         │  Frontend Instances  │      │  Frontend Instances  │
         │  (React + Nginx)     │      │  (React + Nginx)     │
         └──────────────────────┘      └──────────────────────┘
                     │                              │
                     └──────────────┬───────────────┘
                                    │
         ┌──────────────────────────▼──────────────────────────┐
         │              API Gateway / Load Balancer              │
         │         (Routes to Backend Instances)                │
         └──────────────────────────┬───────────────────────────┘
                                    │
         ┌──────────────────────────┼───────────────────────────┐
         │                          │                            │
┌────────▼────────┐        ┌────────▼────────┐        ┌────────▼────────┐
│ Backend Instance│        │ Backend Instance│        │ Backend Instance│
│  (Express API)  │        │  (Express API)  │        │  (Express API)  │
│                 │        │                 │        │                 │
│ ┌────────────┐  │        │ ┌────────────┐  │        │ ┌────────────┐  │
│ │WebSocket   │  │        │ │WebSocket   │  │        │ │WebSocket   │  │
│ │Server      │  │        │ │Server      │  │        │ │Server      │  │
│ └────────────┘  │        │ └────────────┘  │        │ └────────────┘  │
└────────┬────────┘        └────────┬────────┘        └────────┬────────┘
         │                          │                            │
         └──────────────────────────┼────────────────────────────┘
                                    │
         ┌──────────────────────────▼──────────────────────────┐
         │              Redis Pub/Sub                           │
         │  (WebSocket message distribution across instances)   │
         └──────────────────────────┬───────────────────────────┘
                                    │
         ┌──────────────────────────┼───────────────────────────┐
         │                          │                            │
┌────────▼────────┐        ┌────────▼────────┐        ┌────────▼────────┐
│ Data Ingestion  │        │ Data Ingestion  │        │ Data Ingestion  │
│   Service 1     │        │   Service 2     │        │   Service N     │
│                 │        │                 │        │                 │
│ - Fetches from  │        │ - Fetches from  │        │ - Fetches from  │
│   External API  │        │   External API  │        │   External API  │
│ - Publishes to  │        │ - Publishes to  │        │ - Publishes to  │
│   Message Queue │        │   Message Queue │        │   Message Queue │
└────────┬────────┘        └────────┬────────┘        └────────┬────────┘
         │                          │                            │
         └──────────────────────────┼────────────────────────────┘
                                    │
         ┌──────────────────────────▼──────────────────────────┐
         │         Message Queue (Kafka/RabbitMQ)              │
         │  - Decouples ingestion from processing              │
         │  - Enables horizontal scaling                       │
         │  - Provides durability and replay capability       │
         └──────────────────────────┬───────────────────────────┘
                                    │
         ┌──────────────────────────▼──────────────────────────┐
         │         Message Consumers (Backend Workers)          │
         │  - Consume price updates from queue                  │
         │  - Write to database                                 │
         │  - Publish to Redis Pub/Sub for WebSocket delivery  │
         └──────────────────────────┬───────────────────────────┘
                                    │
         ┌──────────────────────────┼───────────────────────────┐
         │                          │                            │
┌────────▼────────┐        ┌────────▼────────┐        ┌────────▼────────┐
│  PostgreSQL     │        │  PostgreSQL     │        │  PostgreSQL     │
│  Primary        │        │  Read Replica 1 │        │  Read Replica N │
│  (Write)        │        │  (Read)         │        │  (Read)         │
└─────────────────┘        └─────────────────┘        └─────────────────┘
         │
         │ Streaming Replication
         │
         │
┌────────▼───────────────────────────────────────────────────────┐
│                    Redis Cache Layer                           │
│  - Latest prices cache (TTL: 1s)                               │
│  - Asset metadata cache                                        │
│  - Session storage                                             │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                    Monitoring & Observability                   │
│  - Prometheus (Metrics)                                         │
│  - Grafana (Dashboards)                                         │
│  - ELK Stack (Logging)                                          │
│  - Jaeger (Distributed Tracing)                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Key Scalability Improvements

1. **Load Balancing**: Multiple frontend and backend instances behind load balancers
2. **Redis Pub/Sub**: Enables WebSocket message distribution across backend instances
3. **Message Queue**: Decouples data ingestion from processing, enables horizontal scaling
4. **Read Replicas**: Distribute read load across multiple database instances
5. **Caching Layer**: Redis for frequently accessed data (latest prices)
6. **Stateless Backend**: All backend instances are stateless, enabling easy horizontal scaling
7. **Monitoring**: Comprehensive observability stack for production operations

## Data Flow (Scalable Architecture)

1. **Data Ingestion**: External APIs → Ingestion Services → Message Queue
2. **Processing**: Message Queue → Consumer Workers → PostgreSQL (Primary) + Redis Pub/Sub
3. **Real-Time Delivery**: Redis Pub/Sub → Backend Instances → WebSocket Clients
4. **API Reads**: Client → Load Balancer → Backend Instance → Redis Cache → PostgreSQL Read Replica
5. **API Writes**: Client → Load Balancer → Backend Instance → PostgreSQL Primary

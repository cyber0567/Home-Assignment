import http from 'http';
import app from './app';
import { WebSocketServer } from './websocket/WebSocketServer';
import { DataIngestionService } from './services/DataIngestionService';
import { AssetRepository } from './db/repositories/AssetRepository';
import { PriceRepository } from './db/repositories/PriceRepository';
import { MarketDataService } from './services/MarketDataService';

const PORT = process.env.PORT || 4000;

// Create HTTP server
const server = http.createServer(app);

// Initialize WebSocket server
const wsServer = new WebSocketServer(server);

// Initialize data ingestion service
const assetRepo = new AssetRepository();
const priceRepo = new PriceRepository();
const marketDataService = new MarketDataService();
const ingestionService = new DataIngestionService(assetRepo, priceRepo, marketDataService, 2000);

// Connect ingestion service to WebSocket server
ingestionService.onPriceUpdate((update) => {
  wsServer.broadcastPriceUpdate(update);
});

// Start data ingestion
ingestionService.start();

// Start server
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`WebSocket server running on ws://localhost:${PORT}/ws`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  ingestionService.stop();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  ingestionService.stop();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

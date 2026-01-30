import { WebSocketServer as WSWebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { PriceUpdate } from '../types';

/**
 * WebSocket server for real-time price updates
 */
export class WebSocketServer {
  private wss: WSWebSocketServer;
  private clients: Set<WebSocket> = new Set();

  constructor(server: Server) {
    this.wss = new WSWebSocketServer({ 
      server,
      path: '/ws'
    });

    this.setupConnectionHandlers();
  }

  private setupConnectionHandlers(): void {
    this.wss.on('connection', (ws: WebSocket) => {
      console.log('New WebSocket client connected');
      this.clients.add(ws);

      ws.on('close', () => {
        console.log('WebSocket client disconnected');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.clients.delete(ws);
      });

      // Send welcome message
      ws.send(JSON.stringify({ 
        type: 'connected',
        message: 'Connected to market data stream' 
      }));
    });
  }

  /**
   * Broadcast price update to all connected clients
   */
  broadcastPriceUpdate(update: PriceUpdate): void {
    const message = JSON.stringify({
      type: 'price_update',
      data: update,
    });

    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(message);
        } catch (error) {
          console.error('Error sending message to client:', error);
        }
      }
    });
  }

  /**
   * Get number of connected clients
   */
  getClientCount(): number {
    return this.clients.size;
  }
}

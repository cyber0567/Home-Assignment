import { useState, useEffect } from 'react';
import axios from 'axios';
import AssetList from './components/AssetList';
import AssetForm from './components/AssetForm';
import AssetDetail from './components/AssetDetail';
import { Asset, PriceUpdate } from './types';
import './App.css';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

function App() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [lastUpdate, setLastUpdate] = useState<PriceUpdate | null>(null);

  useEffect(() => {
    fetchAssets();
    connectWebSocket();
  }, []);

  const fetchAssets = async () => {
    try {
      setLoading(true);
      const response = await axios.get<Asset[]>(`${API_BASE_URL}/assets`);
      setAssets(response.data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch assets');
      console.error('Error fetching assets:', err);
    } finally {
      setLoading(false);
    }
  };

  const connectWebSocket = () => {
    // In Docker/production, nginx proxies /ws to backend
    // In development, connect directly to backend
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const isDevelopment = window.location.port === '3000';
    const wsUrl = isDevelopment 
      ? `${wsProtocol}//${window.location.hostname}:4000/ws`
      : `${wsProtocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('WebSocket connected');
      setWsConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        
        if (message.type === 'price_update') {
          const update = message.data;
          setLastUpdate(update);
          setAssets((prevAssets) =>
            prevAssets.map((asset) =>
              asset.symbol === update.symbol
                ? {
                    ...asset,
                    latest_price: update.price,
                    latest_price_timestamp: new Date(update.timestamp),
                  }
                : asset
            )
          );
        }
      } catch (err) {
        console.error('Error parsing WebSocket message:', err);
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setWsConnected(false);
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected');
      setWsConnected(false);
      // Attempt to reconnect after 3 seconds
      setTimeout(connectWebSocket, 3000);
    };
  };

  const handleAssetCreated = () => {
    fetchAssets();
  };

  const handleAssetDeleted = () => {
    fetchAssets();
  };

  useEffect(() => {
    if (!selectedAsset) {
      return;
    }
    const updated = assets.find((asset) => asset.id === selectedAsset.id);
    if (updated) {
      setSelectedAsset(updated);
    }
  }, [assets, selectedAsset]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Real-Time Market Data Platform</h1>
        <div className="status-indicator">
          <span className={`status-dot ${wsConnected ? 'connected' : 'disconnected'}`}></span>
          <span>{wsConnected ? 'Connected' : 'Disconnected'}</span>
        </div>
      </header>

      <main className="app-main">
        <div className="container">
          {!selectedAsset && <AssetForm onAssetCreated={handleAssetCreated} />}

          {loading && <div className="loading">Loading assets...</div>}
          
          {error && (
            <div className="error">
              Error: {error}
              <button onClick={fetchAssets}>Retry</button>
            </div>
          )}

          {!loading && !error && !selectedAsset && (
            <AssetList
              assets={assets}
              onAssetDeleted={handleAssetDeleted}
              onAssetSelected={setSelectedAsset}
            />
          )}

          {!loading && !error && selectedAsset && (
            <AssetDetail
              asset={selectedAsset}
              onBack={() => setSelectedAsset(null)}
              lastUpdate={lastUpdate}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default App;

import { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { Asset, PriceUpdate } from '../types';
import './AssetDetail.css';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

interface PricePoint {
  price: number;
  timestamp: string;
}

interface AssetMetadata {
  symbol: string;
  status: string;
  baseAsset: string;
  quoteAsset: string;
  baseAssetPrecision: number;
  quoteAssetPrecision: number;
  minQty?: string;
  maxQty?: string;
  stepSize?: string;
  minNotional?: string;
}

interface AssetDetailProps {
  asset: Asset;
  onBack: () => void;
  lastUpdate: PriceUpdate | null;
}

const VIEW_MODES = [
  { label: '1M', minutes: 1 },
  { label: '5M', minutes: 5 },
  { label: '1H', minutes: 60 },
  { label: '1D', minutes: 60 * 24 },
];

const MAX_POINTS = 300;
const MAX_API_LIMIT = 20000;

const AssetDetail = ({ asset, onBack, lastUpdate }: AssetDetailProps) => {
  const [viewMinutes, setViewMinutes] = useState(VIEW_MODES[1].minutes);
  const [history, setHistory] = useState<PricePoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<AssetMetadata | null>(null);
  const [metadataError, setMetadataError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      setError(null);

      const since = new Date(Date.now() - viewMinutes * 60 * 1000);
      const expectedPoints = Math.ceil((viewMinutes * 60) / 2);
      const limit = Math.min(MAX_API_LIMIT, Math.max(200, expectedPoints));

      try {
        const response = await axios.get<PricePoint[]>(
          `${API_BASE_URL}/assets/${asset.id}/history`,
          {
            params: {
              since: since.toISOString(),
              limit,
            },
          }
        );

        setHistory(
          response.data.map((point) => ({
            price: Number(point.price),
            timestamp: point.timestamp,
          }))
        );
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load history');
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [asset.id, viewMinutes]);

  useEffect(() => {
    let cancelled = false;
    const fetchMetadata = async () => {
      setMetadataError(null);
      try {
        const response = await axios.get<AssetMetadata>(
          `${API_BASE_URL}/assets/${asset.id}/metadata`
        );
        if (!cancelled) {
          setMetadata(response.data);
        }
      } catch (err: any) {
        if (!cancelled) {
          setMetadata(null);
          setMetadataError(err.response?.data?.error || 'Failed to load metadata');
        }
      }
    };

    fetchMetadata();
    return () => {
      cancelled = true;
    };
  }, [asset.id]);

  useEffect(() => {
    if (!lastUpdate || lastUpdate.symbol !== asset.symbol) {
      return;
    }

    setHistory((prev) => {
      const next = [...prev, { price: lastUpdate.price, timestamp: lastUpdate.timestamp }];
      const cutoff = Date.now() - viewMinutes * 60 * 1000;
      return next.filter((point) => new Date(point.timestamp).getTime() >= cutoff);
    });
  }, [lastUpdate, asset.symbol, viewMinutes]);

  const displayPoints = useMemo(() => {
    if (history.length === 0) {
      return [];
    }

    const sorted = [...history].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    if (sorted.length <= MAX_POINTS) {
      return sorted;
    }

    const step = Math.ceil(sorted.length / MAX_POINTS);
    return sorted.filter((_, index) => index % step === 0);
  }, [history]);

  const formatAxisPrice = (value: number) => `$${value.toFixed(2)}`;

  const formatTimeLabel = (timestamp: string) => {
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) {
      return '';
    }
    if (viewMinutes >= 60 * 24) {
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    }
    return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.clearRect(0, 0, rect.width, rect.height);

    if (displayPoints.length === 0) {
      return;
    }

    const prices = displayPoints.map((point) => point.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const range = max - min;
    const isFlat = range <= Number.EPSILON;
    const padding = { top: 16, right: 16, bottom: 28, left: 56 };
    const width = rect.width - padding.left - padding.right;
    const height = rect.height - padding.top - padding.bottom;

    ctx.strokeStyle = '#e9eef3';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding.left, padding.top);
    ctx.lineTo(padding.left, padding.top + height);
    ctx.lineTo(padding.left + width, padding.top + height);
    ctx.stroke();

    const yTicks = 4;
    ctx.fillStyle = '#95a5a6';
    ctx.font = '12px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    if (isFlat) {
      const y = padding.top + height / 2;
      ctx.strokeStyle = '#f0f3f6';
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(padding.left + width, y);
      ctx.stroke();
      ctx.fillText(formatAxisPrice(min), padding.left - 6, y);
    } else {
      for (let i = 0; i <= yTicks; i += 1) {
        const value = min + (range * i) / yTicks;
        const y = padding.top + height - (height * i) / yTicks;
        ctx.strokeStyle = '#f0f3f6';
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(padding.left + width, y);
        ctx.stroke();
        ctx.fillText(formatAxisPrice(value), padding.left - 6, y);
      }
    }

    ctx.strokeStyle = '#3498db';
    ctx.lineWidth = 2;
    ctx.beginPath();

    if (displayPoints.length === 1 || isFlat) {
      const y = padding.top + height / 2;
      ctx.moveTo(padding.left, y);
      ctx.lineTo(padding.left + width, y);
      ctx.stroke();

      ctx.fillStyle = '#7f8c8d';
      ctx.font = '12px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('No change', padding.left, padding.top - 4);
      ctx.textAlign = 'right';
      ctx.fillText(formatAxisPrice(min), padding.left + width, padding.top - 4);
      return;
    } else {
      displayPoints.forEach((point, index) => {
        const x = padding.left + (index / (displayPoints.length - 1)) * width;
        const y = padding.top + height - ((point.price - min) / range) * height;
        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
    }

    ctx.stroke();

    const xLabelIndices = [
      0,
      Math.floor((displayPoints.length - 1) / 2),
      displayPoints.length - 1,
    ];
    ctx.fillStyle = '#95a5a6';
    ctx.font = '11px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    xLabelIndices.forEach((index) => {
      const point = displayPoints[index];
      const x = padding.left + (index / (displayPoints.length - 1)) * width;
      const label = formatTimeLabel(point.timestamp);
      if (label) {
        ctx.fillText(label, x, padding.top + height + 6);
      }
    });
  }, [displayPoints]);

  const formatPrice = (price: number | string | null) => {
    if (price === null) {
      return 'N/A';
    }
    const numeric = typeof price === 'number' ? price : Number(price);
    if (Number.isNaN(numeric)) {
      return 'N/A';
    }
    return `$${numeric.toFixed(2)}`;
  };

  return (
    <div className="asset-detail">
      <div className="asset-detail-header">
        <button type="button" className="back-button" onClick={onBack}>
          ← Back
        </button>
        <div className="asset-detail-title">
          <div className="asset-detail-symbol">{asset.symbol}</div>
          <div className="asset-detail-name">{asset.name || 'Unnamed asset'}</div>
        </div>
        <div className="asset-detail-price">
          <div className="price-label">Current price</div>
          <div className="price-value">{formatPrice(asset.latest_price)}</div>
        </div>
      </div>

      <div className="asset-detail-controls">
        <div className="view-modes">
          {VIEW_MODES.map((mode) => (
            <button
              key={mode.label}
              type="button"
              className={`mode-button ${viewMinutes === mode.minutes ? 'active' : ''}`}
              onClick={() => setViewMinutes(mode.minutes)}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <div className="asset-detail-status">
          {loading && <span>Loading data...</span>}
          {!loading && error && <span className="error-text">{error}</span>}
          {!loading && !error && <span>{displayPoints.length} points</span>}
        </div>
      </div>

      <div className="asset-metadata">
        <div className="metadata-title">Symbol metadata</div>
        {metadataError && (
          <div className="metadata-error">{metadataError}</div>
        )}
        {!metadataError && metadata && (
          <div className="metadata-grid">
            <div className="metadata-item">
              <span className="metadata-label">Symbol</span>
              <span className="metadata-value">{metadata.symbol}</span>
            </div>
            <div className="metadata-item">
              <span className="metadata-label">Status</span>
              <span className="metadata-value">{metadata.status}</span>
            </div>
            <div className="metadata-item">
              <span className="metadata-label">Base asset</span>
              <span className="metadata-value">{metadata.baseAsset}</span>
            </div>
            <div className="metadata-item">
              <span className="metadata-label">Quote asset</span>
              <span className="metadata-value">{metadata.quoteAsset}</span>
            </div>
            <div className="metadata-item">
              <span className="metadata-label">Base precision</span>
              <span className="metadata-value">{metadata.baseAssetPrecision}</span>
            </div>
            <div className="metadata-item">
              <span className="metadata-label">Quote precision</span>
              <span className="metadata-value">{metadata.quoteAssetPrecision}</span>
            </div>
            <div className="metadata-item">
              <span className="metadata-label">Min qty</span>
              <span className="metadata-value">{metadata.minQty || '—'}</span>
            </div>
            <div className="metadata-item">
              <span className="metadata-label">Max qty</span>
              <span className="metadata-value">{metadata.maxQty || '—'}</span>
            </div>
            <div className="metadata-item">
              <span className="metadata-label">Step size</span>
              <span className="metadata-value">{metadata.stepSize || '—'}</span>
            </div>
            <div className="metadata-item">
              <span className="metadata-label">Min notional</span>
              <span className="metadata-value">{metadata.minNotional || '—'}</span>
            </div>
          </div>
        )}
        {!metadataError && !metadata && (
          <div className="metadata-empty">Metadata not available</div>
        )}
      </div>

      <div className="asset-detail-chart">
        <canvas ref={canvasRef} className="price-canvas" />
      </div>
    </div>
  );
};

export default AssetDetail;

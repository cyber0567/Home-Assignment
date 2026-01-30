import axios from 'axios';
import { Asset } from '../types';
import './AssetList.css';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

interface AssetListProps {
  assets: Asset[];
  onAssetDeleted: () => void;
  onAssetSelected: (asset: Asset) => void;
}

const AssetList = ({ assets, onAssetDeleted, onAssetSelected }: AssetListProps) => {
  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this asset?')) {
      return;
    }

    try {
      await axios.delete(`${API_BASE_URL}/assets/${id}`);
      onAssetDeleted();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to delete asset');
    }
  };

  const formatPrice = (price: number | string | null): string => {
    if (price === null) return 'N/A';

    const numericPrice =
      typeof price === 'number' ? price : Number(price);

    if (Number.isNaN(numericPrice)) return 'N/A';

    return `$${numericPrice.toFixed(2)}`;
  };

  const formatTimestamp = (
    timestamp: Date | string | null
  ): string => {
    if (!timestamp) return 'N/A';

    const date =
      timestamp instanceof Date
        ? timestamp
        : new Date(timestamp);

    return Number.isNaN(date.getTime())
      ? 'N/A'
      : date.toLocaleTimeString();
  };

  if (assets.length === 0) {
    return (
      <div className="asset-list-empty">
        <p>No assets tracked yet. Add an asset to get started!</p>
      </div>
    );
  }

  return (
    <div className="asset-list-container">
      <h2>Tracked Assets ({assets.length})</h2>

      <div className="asset-grid">
        {assets.map((asset) => (
          <div key={asset.id} className="asset-card">
            <div className="asset-header">
              <div className="asset-symbol">{asset.symbol}</div>

              <div className="asset-actions">
                {asset.latest_price !== null && (
                  <div className="price-indicator">
                    <span className="pulse-dot" />
                    Live
                  </div>
                )}

                <button
                  className="delete-button"
                  onClick={() => handleDelete(asset.id)}
                  aria-label="Delete asset"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="asset-name">{asset.name || ''}</div>

            <div className="asset-price">
              <span className="price-label">Price:</span>
              <span className="price-value">
                {formatPrice(asset.latest_price)}
              </span>
            </div>

            <div className="asset-timestamp">
              Updated:{' '}
              {formatTimestamp(asset.latest_price_timestamp)}
            </div>

            <button
              className="detail-button"
              type="button"
              onClick={() => onAssetSelected(asset)}
            >
              View details
            </button>

          </div>
        ))}
      </div>
    </div>
  );
};

export default AssetList;

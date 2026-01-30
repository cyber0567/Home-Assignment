import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './AssetForm.css';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

interface AssetFormProps {
  onAssetCreated: () => void;
}

const AssetForm: React.FC<AssetFormProps> = ({ onAssetCreated }) => {
  const [symbol, setSymbol] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [symbols, setSymbols] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fetchSymbols = async () => {
      try {
        const response = await axios.get<{ symbols: string[] }>(
          `${API_BASE_URL}/assets/market-symbols`,
          { params: { quote: 'USDT' } }
        );
        if (!cancelled) {
          setSymbols(response.data.symbols || []);
        }
      } catch (err) {
        if (!cancelled) {
          setSymbols([]);
        }
      }
    };

    fetchSymbols();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!symbol.trim()) {
      setError('Symbol is required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await axios.post(`${API_BASE_URL}/assets`, {
        symbol: symbol.trim().toUpperCase(),
        name: name.trim() || undefined,
      });

      setSymbol('');
      setName('');
      onAssetCreated();
    } catch (err: any) {
      const details = err.response?.data?.details;
      const validationMessage = Array.isArray(details)
        ? details.map((item: { message?: string }) => item.message).filter(Boolean).join(', ')
        : details?.message;

      setError(validationMessage || err.response?.data?.error || 'Failed to create asset');
    } finally {
      setLoading(false);
    }
  };

  const filteredSymbols = symbols.filter((item) => item.includes(symbol));

  return (
    <div className="asset-form-container">
      <h2>Add New Asset</h2>
      <form onSubmit={handleSubmit} className="asset-form">
        <div className="form-group">
          <label htmlFor="symbol">Symbol *</label>
          <div className="input-with-suggestions">
            <input
              id="symbol"
              type="search"
              value={symbol}
              onChange={(e) => {
                setSymbol(e.target.value.toUpperCase());
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 100)}
              placeholder="Search symbol (e.g., BTCUSDT, ETHUSDT)"
              required
              disabled={loading}
              autoComplete="off"
            />
            {showSuggestions && (
              <div className="symbol-suggestions" role="listbox">
                {symbols.length === 0 && (
                  <div className="suggestion-empty">No symbols loaded</div>
                )}
                {symbols.length > 0 && filteredSymbols.length === 0 && (
                    <div className="suggestion-empty">No matches</div>
                  )}
                {symbols.length > 0 &&
                  filteredSymbols
                    .slice(0, 50)
                    .map((item) => (
                      <button
                        key={item}
                        type="button"
                        className="suggestion-item"
                        onMouseDown={() => {
                          setSymbol(item);
                          setShowSuggestions(false);
                        }}
                      >
                        {item}
                      </button>
                    ))}
              </div>
            )}
          </div>
          <div className="input-hint">
            Type to search valid market symbols (Binance USDT pairs).
          </div>
          <div className="input-hint-secondary">
            Click a suggestion to select. Examples: BTCUSDT, ETHUSDT.
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="name">Name (optional)</label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Apple Inc."
            disabled={loading}
          />
        </div>

        {error && <div className="form-error">{error}</div>}

        <button type="submit" disabled={loading} className="submit-button">
          {loading ? 'Adding...' : 'Add Asset'}
        </button>
      </form>
    </div>
  );
};

export default AssetForm;

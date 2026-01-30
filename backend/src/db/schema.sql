-- Market Data Platform Database Schema

-- Table for tracking which assets we're monitoring
CREATE TABLE IF NOT EXISTS tracked_assets (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table for storing price data
-- Using a time-series optimized structure
CREATE TABLE IF NOT EXISTS price_data (
    id SERIAL PRIMARY KEY,
    asset_id INTEGER NOT NULL REFERENCES tracked_assets(id) ON DELETE CASCADE,
    price DECIMAL(20, 8) NOT NULL,
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_price_data_asset_id ON price_data(asset_id);
CREATE INDEX IF NOT EXISTS idx_price_data_timestamp ON price_data(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_price_data_asset_timestamp ON price_data(asset_id, timestamp DESC);

-- Composite index for common query pattern: latest price per asset
CREATE INDEX IF NOT EXISTS idx_price_data_latest ON price_data(asset_id, timestamp DESC);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to auto-update updated_at
CREATE TRIGGER update_tracked_assets_updated_at BEFORE UPDATE ON tracked_assets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

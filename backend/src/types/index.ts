// Domain types

export interface TrackedAsset {
  id: number;
  symbol: string;
  name: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface PriceData {
  id: number;
  asset_id: number;
  price: number;
  timestamp: Date;
  created_at: Date;
}

export interface AssetWithLatestPrice extends TrackedAsset {
  latest_price: number | null;
  latest_price_timestamp: Date | null;
}

export interface CreateAssetRequest {
  symbol: string;
  name?: string;
}

export interface PriceUpdate {
  symbol: string;
  price: number;
  timestamp: Date;
}

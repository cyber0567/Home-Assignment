export interface Asset {
  id: number;
  symbol: string;
  name: string | null;
  latest_price: number | string | null;
  latest_price_timestamp: Date | string | null;
}

export interface PriceUpdate {
  symbol: string;
  price: number;
  timestamp: string;
}

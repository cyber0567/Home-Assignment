import https from 'https';

interface BinanceTickerResponse {
  symbol: string;
  price: string;
}

interface BinanceExchangeInfoResponse {
  symbols: Array<{
    symbol: string;
    status: string;
    baseAsset: string;
    quoteAsset: string;
    baseAssetPrecision: number;
    quoteAssetPrecision: number;
    filters: Array<{
      filterType: string;
      minQty?: string;
      maxQty?: string;
      stepSize?: string;
      minNotional?: string;
      notional?: string;
    }>;
  }>;
}

export class MarketDataService {
  private symbolsCache: { symbols: string[]; expiresAt: number } | null = null;
  private exchangeInfoCache: {
    data: BinanceExchangeInfoResponse;
    expiresAt: number;
  } | null = null;

  async getLatestPrice(symbol: string): Promise<number | null> {
    const response = await this.getJson<BinanceTickerResponse>(
      `https://api.binance.com/api/v3/ticker/price?symbol=${encodeURIComponent(symbol)}`
    );

    if (!response?.price) {
      return null;
    }

    const price = Number(response.price);
    return Number.isNaN(price) ? null : price;
  }

  async getSymbols(quoteAsset: string = 'USDT'): Promise<string[]> {
    const now = Date.now();
    if (this.symbolsCache && this.symbolsCache.expiresAt > now) {
      return this.symbolsCache.symbols;
    }

    const response = await this.getJson<BinanceExchangeInfoResponse>(
      'https://api.binance.com/api/v3/exchangeInfo'
    );

    const symbols = response?.symbols
      ? response.symbols
          .filter((item) => item.status === 'TRADING' && item.quoteAsset === quoteAsset)
          .map((item) => item.symbol)
      : [];

    this.symbolsCache = {
      symbols,
      expiresAt: now + 5 * 60 * 1000,
    };

    return symbols;
  }

  async getSymbolMetadata(symbol: string): Promise<{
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
  } | null> {
    const exchangeInfo = await this.getExchangeInfo();
    if (!exchangeInfo) {
      return null;
    }

    const normalized = symbol.toUpperCase();
    const match = exchangeInfo.symbols.find((item) => item.symbol === normalized);
    if (!match) {
      return null;
    }

    const lotSize = match.filters.find((filter) => filter.filterType === 'LOT_SIZE');
    const notional =
      match.filters.find((filter) => filter.filterType === 'MIN_NOTIONAL') ||
      match.filters.find((filter) => filter.filterType === 'NOTIONAL');

    return {
      symbol: match.symbol,
      status: match.status,
      baseAsset: match.baseAsset,
      quoteAsset: match.quoteAsset,
      baseAssetPrecision: match.baseAssetPrecision,
      quoteAssetPrecision: match.quoteAssetPrecision,
      minQty: lotSize?.minQty,
      maxQty: lotSize?.maxQty,
      stepSize: lotSize?.stepSize,
      minNotional: notional?.minNotional || notional?.notional,
    };
  }

  private async getExchangeInfo(): Promise<BinanceExchangeInfoResponse | null> {
    const now = Date.now();
    if (this.exchangeInfoCache && this.exchangeInfoCache.expiresAt > now) {
      return this.exchangeInfoCache.data;
    }

    const response = await this.getJson<BinanceExchangeInfoResponse>(
      'https://api.binance.com/api/v3/exchangeInfo'
    );

    if (!response) {
      return null;
    }

    this.exchangeInfoCache = {
      data: response,
      expiresAt: now + 5 * 60 * 1000,
    };

    return response;
  }

  private getJson<T>(url: string): Promise<T | null> {
    return new Promise((resolve) => {
      https
        .get(url, (res) => {
          let data = '';

          res.on('data', (chunk) => {
            data += chunk;
          });

          res.on('end', () => {
            if (!res.statusCode || res.statusCode < 200 || res.statusCode >= 300) {
              resolve(null);
              return;
            }

            try {
              resolve(JSON.parse(data) as T);
            } catch (error) {
              resolve(null);
            }
          });
        })
        .on('error', () => {
          resolve(null);
        });
    });
  }
}

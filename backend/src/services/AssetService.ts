import { AssetRepository } from '../db/repositories/AssetRepository';
import { PriceRepository } from '../db/repositories/PriceRepository';
import { TrackedAsset, CreateAssetRequest, AssetWithLatestPrice, PriceData } from '../types';
import { MarketDataService } from './MarketDataService';

export class AssetService {
  constructor(
    private assetRepo: AssetRepository,
    private priceRepo: PriceRepository,
    private marketDataService: MarketDataService
  ) {}

  async getAllAssets(): Promise<AssetWithLatestPrice[]> {
    const assets = await this.assetRepo.findAll();
    
    if (assets.length === 0) {
      return [];
    }

    const assetIds = assets.map((a) => a.id);
    const latestPrices = await this.priceRepo.getLatestPricesForAssets(assetIds);

    return assets.map((asset) => {
      const priceData = latestPrices.get(asset.id);
      return {
        ...asset,
        latest_price: priceData?.price || null,
        latest_price_timestamp: priceData?.timestamp || null,
      };
    });
  }

  async getAssetById(id: number): Promise<AssetWithLatestPrice | null> {
    const asset = await this.assetRepo.findById(id);
    if (!asset) {
      return null;
    }

    const latestPrice = await this.priceRepo.getLatestPrice(asset.id);
    return {
      ...asset,
      latest_price: latestPrice?.price || null,
      latest_price_timestamp: latestPrice?.timestamp || null,
    };
  }

  async getAssetHistory(
    id: number,
    limit: number,
    offset: number
  ): Promise<PriceData[] | null> {
    const asset = await this.assetRepo.findById(id);
    if (!asset) {
      return null;
    }

    return this.priceRepo.getPriceHistory(id, limit, offset);
  }

  async getAssetHistorySince(
    id: number,
    since: Date,
    limit: number
  ): Promise<PriceData[] | null> {
    const asset = await this.assetRepo.findById(id);
    if (!asset) {
      return null;
    }

    return this.priceRepo.getPriceHistorySince(id, since, limit);
  }

  async getMarketSymbols(quoteAsset?: string): Promise<string[]> {
    return this.marketDataService.getSymbols(quoteAsset);
  }

  async getAssetMetadata(id: number): Promise<{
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
    const asset = await this.assetRepo.findById(id);
    if (!asset) {
      return null;
    }

    return this.marketDataService.getSymbolMetadata(asset.symbol);
  }

  async createAsset(data: CreateAssetRequest): Promise<TrackedAsset> {
    // Check if asset already exists
    const existing = await this.assetRepo.findBySymbol(data.symbol);
    if (existing) {
      throw new Error(`Asset with symbol ${data.symbol} already exists`);
    }

    const latestPrice = await this.marketDataService.getLatestPrice(data.symbol);
    if (latestPrice === null) {
      throw new Error('Invalid or unsupported symbol');
    }

    return await this.assetRepo.create(data);
  }

  async deleteAsset(id: number): Promise<boolean> {
    return await this.assetRepo.delete(id);
  }

  async deleteAssetBySymbol(symbol: string): Promise<boolean> {
    return await this.assetRepo.deleteBySymbol(symbol);
  }
}

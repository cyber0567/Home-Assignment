import { Request, Response } from 'express';
import { AssetService } from '../services/AssetService';
import { CreateAssetRequest } from '../types';
import { z } from 'zod';

const createAssetSchema = z.object({
  symbol: z.string().min(1).max(50),
  name: z.string().max(255).optional(),
});

const historyQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(20000).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  since: z.coerce.date().optional(),
});

const marketSymbolsQuerySchema = z.object({
  quote: z.string().min(2).max(10).optional(),
});

export class AssetController {
  constructor(private assetService: AssetService) {}

  async getAllAssets(req: Request, res: Response): Promise<void> {
    try {
      const assets = await this.assetService.getAllAssets();
      res.json(assets);
    } catch (error) {
      console.error('Error fetching assets:', error);
      res.status(500).json({ error: 'Failed to fetch assets' });
    }
  }

  async getAssetById(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        res.status(400).json({ error: 'Invalid asset ID' });
        return;
      }

      const asset = await this.assetService.getAssetById(id);
      if (!asset) {
        res.status(404).json({ error: 'Asset not found' });
        return;
      }

      res.json(asset);
    } catch (error) {
      console.error('Error fetching asset:', error);
      res.status(500).json({ error: 'Failed to fetch asset' });
    }
  }

  async getAssetHistory(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        res.status(400).json({ error: 'Invalid asset ID' });
        return;
      }

      const queryResult = historyQuerySchema.safeParse(req.query);
      if (!queryResult.success) {
        res.status(400).json({
          error: 'Validation failed',
          details: queryResult.error.errors,
        });
        return;
      }

      const limit = queryResult.data.limit ?? 50;
      const offset = queryResult.data.offset ?? 0;
      const since = queryResult.data.since;

      const history = since
        ? await this.assetService.getAssetHistorySince(id, since, limit)
        : await this.assetService.getAssetHistory(id, limit, offset);
      if (!history) {
        res.status(404).json({ error: 'Asset not found' });
        return;
      }

      res.json(history);
    } catch (error) {
      console.error('Error fetching asset history:', error);
      res.status(500).json({ error: 'Failed to fetch asset history' });
    }
  }

  async getMarketSymbols(req: Request, res: Response): Promise<void> {
    try {
      const queryResult = marketSymbolsQuerySchema.safeParse(req.query);
      if (!queryResult.success) {
        res.status(400).json({
          error: 'Validation failed',
          details: queryResult.error.errors,
        });
        return;
      }

      const quote = queryResult.data.quote;
      const symbols = await this.assetService.getMarketSymbols(quote);
      res.json({ symbols });
    } catch (error) {
      console.error('Error fetching market symbols:', error);
      res.status(500).json({ error: 'Failed to fetch market symbols' });
    }
  }

  async getAssetMetadata(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        res.status(400).json({ error: 'Invalid asset ID' });
        return;
      }

      const metadata = await this.assetService.getAssetMetadata(id);
      if (!metadata) {
        res.status(404).json({ error: 'Metadata not found' });
        return;
      }

      res.json(metadata);
    } catch (error) {
      console.error('Error fetching asset metadata:', error);
      res.status(500).json({ error: 'Failed to fetch asset metadata' });
    }
  }

  async createAsset(req: Request, res: Response): Promise<void> {
    try {
      const validationResult = createAssetSchema.safeParse(req.body);
      if (!validationResult.success) {
        res.status(400).json({ 
          error: 'Validation failed', 
          details: validationResult.error.errors 
        });
        return;
      }

      const data: CreateAssetRequest = validationResult.data;
      const asset = await this.assetService.createAsset(data);
      res.status(201).json(asset);
    } catch (error: any) {
      if (error.message?.includes('already exists')) {
        res.status(409).json({ error: error.message });
        return;
      }
      if (error.message?.includes('Invalid or unsupported symbol')) {
        res.status(400).json({ error: error.message });
        return;
      }
      console.error('Error creating asset:', error);
      res.status(500).json({ error: 'Failed to create asset' });
    }
  }

  async deleteAsset(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        res.status(400).json({ error: 'Invalid asset ID' });
        return;
      }

      const deleted = await this.assetService.deleteAsset(id);
      if (!deleted) {
        res.status(404).json({ error: 'Asset not found' });
        return;
      }

      res.status(204).send();
    } catch (error) {
      console.error('Error deleting asset:', error);
      res.status(500).json({ error: 'Failed to delete asset' });
    }
  }
}

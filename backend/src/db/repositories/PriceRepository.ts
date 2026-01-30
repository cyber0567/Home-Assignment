import pool from '../connection';
import { PriceData } from '../../types';

export class PriceRepository {
  async create(assetId: number, price: number, timestamp?: Date): Promise<PriceData> {
    const ts = timestamp || new Date();
    const result = await pool.query(
      'INSERT INTO price_data (asset_id, price, timestamp) VALUES ($1, $2, $3) RETURNING id, asset_id, price, timestamp, created_at',
      [assetId, price, ts]
    );
    return result.rows[0];
  }

  async getLatestPrice(assetId: number): Promise<PriceData | null> {
    const result = await pool.query(
      `SELECT id, asset_id, price, timestamp, created_at 
       FROM price_data 
       WHERE asset_id = $1 
       ORDER BY timestamp DESC 
       LIMIT 1`,
      [assetId]
    );
    return result.rows[0] || null;
  }

  async getLatestPricesForAssets(assetIds: number[]): Promise<Map<number, PriceData>> {
    if (assetIds.length === 0) {
      return new Map();
    }

    // Use DISTINCT ON for efficient latest price per asset
    const result = await pool.query(
      `SELECT DISTINCT ON (asset_id) id, asset_id, price, timestamp, created_at
       FROM price_data
       WHERE asset_id = ANY($1::int[])
       ORDER BY asset_id, timestamp DESC`,
      [assetIds]
    );

    const priceMap = new Map<number, PriceData>();
    result.rows.forEach((row) => {
      priceMap.set(row.asset_id, row);
    });
    return priceMap;
  }

  async getPriceHistory(
    assetId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<PriceData[]> {
    const result = await pool.query(
      `SELECT id, asset_id, price, timestamp, created_at
       FROM price_data
       WHERE asset_id = $1
       ORDER BY timestamp DESC
       LIMIT $2 OFFSET $3`,
      [assetId, limit, offset]
    );
    return result.rows;
  }

  async getPriceHistorySince(
    assetId: number,
    since: Date,
    limit: number
  ): Promise<PriceData[]> {
    const result = await pool.query(
      `SELECT id, asset_id, price, timestamp, created_at
       FROM price_data
       WHERE asset_id = $1 AND timestamp >= $2
       ORDER BY timestamp ASC
       LIMIT $3`,
      [assetId, since, limit]
    );
    return result.rows;
  }

  async getPricesAfterTimestamp(assetId: number, timestamp: Date): Promise<PriceData[]> {
    const result = await pool.query(
      `SELECT id, asset_id, price, timestamp, created_at
       FROM price_data
       WHERE asset_id = $1 AND timestamp > $2
       ORDER BY timestamp ASC`,
      [assetId, timestamp]
    );
    return result.rows;
  }
}

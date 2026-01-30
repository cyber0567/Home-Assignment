import pool from '../connection';
import { TrackedAsset, CreateAssetRequest } from '../../types';

export class AssetRepository {
  async findAll(): Promise<TrackedAsset[]> {
    const result = await pool.query(
      'SELECT id, symbol, name, created_at, updated_at FROM tracked_assets ORDER BY symbol'
    );
    return result.rows;
  }

  async findById(id: number): Promise<TrackedAsset | null> {
    const result = await pool.query(
      'SELECT id, symbol, name, created_at, updated_at FROM tracked_assets WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  async findBySymbol(symbol: string): Promise<TrackedAsset | null> {
    const result = await pool.query(
      'SELECT id, symbol, name, created_at, updated_at FROM tracked_assets WHERE symbol = $1',
      [symbol]
    );
    return result.rows[0] || null;
  }

  async create(data: CreateAssetRequest): Promise<TrackedAsset> {
    const result = await pool.query(
      'INSERT INTO tracked_assets (symbol, name) VALUES ($1, $2) RETURNING id, symbol, name, created_at, updated_at',
      [data.symbol, data.name || null]
    );
    return result.rows[0];
  }

  async delete(id: number): Promise<boolean> {
    const result = await pool.query(
      'DELETE FROM tracked_assets WHERE id = $1',
      [id]
    );
    return result.rowCount ? result.rowCount > 0 : false;
  }

  async deleteBySymbol(symbol: string): Promise<boolean> {
    const result = await pool.query(
      'DELETE FROM tracked_assets WHERE symbol = $1',
      [symbol]
    );
    return result.rowCount ? result.rowCount > 0 : false;
  }
}

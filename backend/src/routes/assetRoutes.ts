import { Router } from 'express';
import { AssetController } from '../controllers/AssetController';
import { AssetService } from '../services/AssetService';
import { AssetRepository } from '../db/repositories/AssetRepository';
import { PriceRepository } from '../db/repositories/PriceRepository';
import { MarketDataService } from '../services/MarketDataService';

const router = Router();

// Initialize dependencies
const assetRepo = new AssetRepository();
const priceRepo = new PriceRepository();
const marketDataService = new MarketDataService();
const assetService = new AssetService(assetRepo, priceRepo, marketDataService);
const assetController = new AssetController(assetService);

// Routes
router.get('/', (req, res) => assetController.getAllAssets(req, res));
router.get('/market-symbols', (req, res) => assetController.getMarketSymbols(req, res));
router.get('/:id/history', (req, res) => assetController.getAssetHistory(req, res));
router.get('/:id/metadata', (req, res) => assetController.getAssetMetadata(req, res));
router.get('/:id', (req, res) => assetController.getAssetById(req, res));
router.post('/', (req, res) => assetController.createAsset(req, res));
router.delete('/:id', (req, res) => assetController.deleteAsset(req, res));

export default router;

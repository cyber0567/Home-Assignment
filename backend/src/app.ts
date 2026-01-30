import express from 'express';
import cors from 'cors';
import assetRoutes from './routes/assetRoutes';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/assets', assetRoutes);

export default app;

import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';

const router = Router();

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/', (_req: Request, res: Response) => {
  const mongoState = mongoose.connection.readyState;
  const mongoStates: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  res.status(mongoState === 1 ? 200 : 503).json({
    success: mongoState === 1,
    data: {
      status: mongoState === 1 ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      mongodb: mongoStates[mongoState] || 'unknown',
    },
  });
});

export default router;

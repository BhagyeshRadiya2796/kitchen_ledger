import { Router, Request, Response } from 'express';
import { Store } from '../models/Store.model';
import { sendSuccess, sendError } from '../utils/response';
import { authMiddleware } from '../middlewares/auth';

const router = Router();

// Create store
router.post('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { name } = req.body;
    if (!name) {
      sendError(res, req, 'Name is required', 422);
      return;
    }
    const store = await Store.create({ name });
    sendSuccess(res, req, store, 201);
  } catch (error: any) {
    sendError(res, req, error.message, 500);
  }
});

// List stores
router.get('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const stores = await Store.find();
    sendSuccess(res, req, stores);
  } catch (error: any) {
    sendError(res, req, error.message, 500);
  }
});

// Get store by ID
router.get('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : req.params.id[0];
    const store = await Store.findById(id);
    if (!store) {
      sendError(res, req, 'Store not found', 404);
      return;
    }
    sendSuccess(res, req, store);
  } catch (error: any) {
    sendError(res, req, error.message, 500);
  }
});

export default router;

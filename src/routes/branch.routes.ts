import { Router, Request, Response } from 'express';
import { Branch } from '../models/Branch.model';
import { Store } from '../models/Store.model';
import { sendSuccess, sendError } from '../utils/response';
import { authMiddleware } from '../middlewares/auth';

const router = Router();

// Create branch
router.post('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, storeId, address } = req.body;
    if (!name || !storeId) {
      sendError(res, req, 'Name and storeId are required', 422);
      return;
    }
    const store = await Store.findById(storeId);
    if (!store) {
      sendError(res, req, 'Store not found', 404);
      return;
    }
    const branch = await Branch.create({ name, storeId, address });
    sendSuccess(res, req, branch, 201);
  } catch (error: any) {
    sendError(res, req, error.message, 500);
  }
});

// List branches
router.get('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { storeId } = req.query;
    const filter = storeId ? { storeId } : {};
    const branches = await Branch.find(filter);
    sendSuccess(res, req, branches);
  } catch (error: any) {
    sendError(res, req, error.message, 500);
  }
});

// Get branch by ID
router.get('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : req.params.id[0];
    const branch = await Branch.findById(id);
    if (!branch) {
      sendError(res, req, 'Branch not found', 404);
      return;
    }
    sendSuccess(res, req, branch);
  } catch (error: any) {
    sendError(res, req, error.message, 500);
  }
});

export default router;

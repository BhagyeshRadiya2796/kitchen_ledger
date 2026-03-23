import { Router } from 'express';
import { rollbackController } from '../controllers/rollback.controller';
import { authMiddleware } from '../middlewares/auth';
import { authorize } from '../middlewares/authorize';

const router = Router();

// All rollback routes require authentication
router.use(authMiddleware);

// POST /api/rollback/entity — only ADMIN and MANAGER can rollback
router.post('/entity', authorize('ADMIN', 'MANAGER'), rollbackController.rollbackToPoint);

export default router;

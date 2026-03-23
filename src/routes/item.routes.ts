import { Router } from 'express';
import { itemController } from '../controllers/item.controller';
import { authMiddleware } from '../middlewares/auth';
import { authorize, branchGuard } from '../middlewares/authorize';

const router = Router({ mergeParams: true });

// All item routes require authentication
router.use(authMiddleware);

// All item routes require branch access verification
router.use(branchGuard);

// GET /api/branches/:branchId/items — all roles can read
router.get('/', itemController.list);

// GET /api/branches/:branchId/items/:id — all roles can read
router.get('/:id', itemController.getById);

// POST /api/branches/:branchId/items — ADMIN, MANAGER, and STAFF can create
router.post('/', authorize('ADMIN', 'MANAGER', 'STAFF'), itemController.create);

// PUT /api/branches/:branchId/items/:id — ADMIN, MANAGER, and STAFF can update
router.put('/:id', authorize('ADMIN', 'MANAGER', 'STAFF'), itemController.update);

// DELETE /api/branches/:branchId/items/:id — only ADMIN and MANAGER can delete
router.delete('/:id', authorize('ADMIN', 'MANAGER'), itemController.delete);

export default router;

import { Router } from 'express';
import { variantController } from '../controllers/variant.controller';
import { authMiddleware } from '../middlewares/auth';
import { authorize, variantBranchGuard } from '../middlewares/authorize';

const router = Router({ mergeParams: true });

// All variant routes require authentication
router.use(authMiddleware);

// All variant routes require branch access verification via the parent item
router.use(variantBranchGuard);

// PUT /api/items/:itemId/variants/bulk — ADMIN, MANAGER, and STAFF can bulk update
router.put('/bulk', authorize('ADMIN', 'MANAGER', 'STAFF'), variantController.bulkUpdate);

// GET /api/items/:itemId/variants — all roles can read
router.get('/', variantController.list);

// GET /api/items/:itemId/variants/:id — all roles can read
router.get('/:id', variantController.getById);

// POST /api/items/:itemId/variants — ADMIN, MANAGER, and STAFF can create
router.post('/', authorize('ADMIN', 'MANAGER', 'STAFF'), variantController.create);

// PUT /api/items/:itemId/variants/:id — ADMIN, MANAGER, and STAFF can update
router.put('/:id', authorize('ADMIN', 'MANAGER', 'STAFF'), variantController.update);

// DELETE /api/items/:itemId/variants/:id — only ADMIN and MANAGER can delete
router.delete('/:id', authorize('ADMIN', 'MANAGER'), variantController.delete);

// PUT /api/items/:itemId/variants/:id/properties — ADMIN, MANAGER, and STAFF can update properties
router.put('/:id/properties', authorize('ADMIN', 'MANAGER', 'STAFF'), variantController.updateProperties);

// DELETE /api/items/:itemId/variants/:id/properties/:key — only ADMIN and MANAGER can remove properties
router.delete('/:id/properties/:key', authorize('ADMIN', 'MANAGER'), variantController.removeProperty);

export default router;

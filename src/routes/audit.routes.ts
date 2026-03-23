import { Router } from 'express';
import { auditController } from '../controllers/audit.controller';
import { rollbackController } from '../controllers/rollback.controller';
import { authMiddleware } from '../middlewares/auth';
import { authorize } from '../middlewares/authorize';

const router = Router();

// All audit routes require authentication
router.use(authMiddleware);

// GET /api/audit-logs?entityType=&entityId=&userId=&from=&to=&page=&limit=
// All roles can view audit logs (branch isolation is enforced at the controller/service layer)
router.get('/', auditController.list);

// GET /api/audit-logs/request/:requestId
router.get('/request/:requestId', auditController.getByRequestId);

// POST /api/audit-logs/request/:requestId/rollback — only ADMIN and MANAGER can rollback
router.post('/request/:requestId/rollback', authorize('ADMIN', 'MANAGER'), rollbackController.rollbackRequest);

// POST /api/audit-logs/:logId/rollback — only ADMIN and MANAGER can rollback
router.post('/:logId/rollback', authorize('ADMIN', 'MANAGER'), rollbackController.rollbackSingle);

export default router;

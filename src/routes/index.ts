import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import storeRoutes from './store.routes';
import branchRoutes from './branch.routes';
import itemRoutes from './item.routes';
import variantRoutes from './variant.routes';
import auditRoutes from './audit.routes';
import activityFeedRoutes from './activityFeed.routes';
import rollbackRoutes from './rollback.routes';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/stores', storeRoutes);
router.use('/branches', branchRoutes);
router.use('/branches/:branchId/items', itemRoutes);
router.use('/items/:itemId/variants', variantRoutes);
router.use('/audit-logs', auditRoutes);
router.use('/activity-feed', activityFeedRoutes);
router.use('/rollback', rollbackRoutes);

export default router;

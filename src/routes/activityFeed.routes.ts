import { Router } from 'express';
import { activityFeedController } from '../controllers/activityFeed.controller';
import { authMiddleware } from '../middlewares/auth';

const router = Router();

// All activity feed routes require authentication
router.use(authMiddleware);

// GET /api/activity-feed
router.get('/', activityFeedController.getFeed);

// GET /api/activity-feed/item/:itemId
router.get('/item/:itemId', activityFeedController.getByItem);

// GET /api/activity-feed/user/:userId
router.get('/user/:userId', activityFeedController.getByUser);

export default router;

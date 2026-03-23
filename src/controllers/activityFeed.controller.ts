import { Request, Response, NextFunction } from 'express';
import { activityFeedService } from '../services/activityFeed.service';
import { sendSuccess, sendError } from '../utils/response';

/**
 * Resolves the effective branchId for activity feed queries.
 * - ADMIN: uses the branchId query param (if provided), otherwise no filter.
 * - MANAGER / STAFF: always filters by their assigned branchId (ignores query param).
 */
function getEffectiveBranchId(req: Request): string | undefined {
  const user = req.user!;

  if (user.role === 'ADMIN') {
    return req.query.branchId as string | undefined;
  }

  // Non-admin users always see only their branch's feed
  return user.branchId;
}

export const activityFeedController = {
  /**
   * GET /api/activity-feed
   * Get grouped activity feed.
   */
  async getFeed(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string, 10) || 20));
      const branchId = getEffectiveBranchId(req);
      const from = req.query.from as string | undefined;
      const to = req.query.to as string | undefined;

      const result = await activityFeedService.getFeed({
        branchId,
        from,
        to,
        page,
        limit,
      });

      sendSuccess(res, req, {
        data: result.data,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: Math.ceil(result.total / result.limit),
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/activity-feed/item/:itemId
   * Get activity feed for a specific item.
   */
  async getByItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const itemId = req.params.itemId as string;

      if (!itemId) {
        sendError(res, req, 'itemId is required', 400);
        return;
      }

      const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string, 10) || 20));
      const branchId = getEffectiveBranchId(req);
      const from = req.query.from as string | undefined;
      const to = req.query.to as string | undefined;

      const result = await activityFeedService.getFeed({
        itemId,
        branchId,
        from,
        to,
        page,
        limit,
      });

      sendSuccess(res, req, {
        data: result.data,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: Math.ceil(result.total / result.limit),
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/activity-feed/user/:userId
   * Get activity feed for a specific user.
   */
  async getByUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.params.userId as string;

      if (!userId) {
        sendError(res, req, 'userId is required', 400);
        return;
      }

      const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string, 10) || 20));
      const branchId = getEffectiveBranchId(req);
      const from = req.query.from as string | undefined;
      const to = req.query.to as string | undefined;

      const result = await activityFeedService.getFeed({
        userId,
        branchId,
        from,
        to,
        page,
        limit,
      });

      sendSuccess(res, req, {
        data: result.data,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: Math.ceil(result.total / result.limit),
        },
      });
    } catch (error) {
      next(error);
    }
  },
};

import { Request, Response, NextFunction } from 'express';
import { rollbackService } from '../services/rollback.service';
import { sendSuccess, sendError } from '../utils/response';
import { AuditEntityType } from '../types';

export const rollbackController = {
  /**
   * POST /api/audit-logs/:logId/rollback
   * Rollback a single audit log entry.
   */
  async rollbackSingle(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const logId = req.params.logId as string;
      const force = req.query.force === 'true';
      const user = req.user!;

      if (!logId) {
        sendError(res, req, 'logId is required', 400);
        return;
      }

      const result = await rollbackService.rollbackSingleLog(
        logId,
        user.id,
        user.name,
        req.requestId,
        force
      );

      if (!result.success) {
        sendSuccess(res, req, result, 200);
        return;
      }

      sendSuccess(res, req, result, 200, 'Rollback completed successfully');
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/audit-logs/request/:requestId/rollback
   * Rollback all changes from a specific request.
   */
  async rollbackRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const targetReqId = req.params.requestId as string;
      const force = req.query.force === 'true';
      const user = req.user!;

      if (!targetReqId) {
        sendError(res, req, 'requestId is required', 400);
        return;
      }

      const result = await rollbackService.rollbackRequest(
        targetReqId,
        user.id,
        user.name,
        req.requestId,
        force
      );

      if (!result.success) {
        sendSuccess(res, req, result, 200);
        return;
      }

      sendSuccess(res, req, result, 200, 'Request rollback completed successfully');
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/rollback/entity
   * Rollback an entity to a point-in-time.
   * Body: { entityType, entityId, targetTimestamp }
   */
  async rollbackToPoint(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { entityType, entityId, targetTimestamp } = req.body as {
        entityType?: AuditEntityType;
        entityId?: string;
        targetTimestamp?: string;
      };
      const force = req.query.force === 'true';
      const user = req.user!;

      if (!entityType || !entityId || !targetTimestamp) {
        sendError(res, req, 'entityType, entityId, and targetTimestamp are required', 400);
        return;
      }

      const validEntityTypes: AuditEntityType[] = ['ITEM', 'VARIANT', 'VARIANT_PROPERTY'];
      if (!validEntityTypes.includes(entityType)) {
        sendError(res, req, 'entityType must be ITEM, VARIANT, or VARIANT_PROPERTY', 400);
        return;
      }

      // Validate timestamp
      const parsedTimestamp = new Date(targetTimestamp);
      if (isNaN(parsedTimestamp.getTime())) {
        sendError(res, req, 'targetTimestamp must be a valid ISO date string', 400);
        return;
      }

      const result = await rollbackService.rollbackToPoint(
        entityType,
        entityId,
        targetTimestamp,
        user.id,
        user.name,
        req.requestId,
        force
      );

      if (!result.success) {
        sendSuccess(res, req, result, 200);
        return;
      }

      sendSuccess(res, req, result, 200, 'Point-in-time rollback completed successfully');
    } catch (error) {
      next(error);
    }
  },
};

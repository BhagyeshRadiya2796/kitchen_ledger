import { Request, Response, NextFunction } from 'express';
import { AuditLog } from '../models/AuditLog.model';
import { sendSuccess, sendPaginated, sendError } from '../utils/response';
import { IAuditLogDocument } from '../models';
import { AuditEntityType } from '../types';
import { withBranchScope } from '../utils/branchScope';

export const auditController = {
  /**
   * GET /api/audit-logs
   * Query audit logs with filters and pagination.
   * Non-admin users only see audit logs for their branch.
   */
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string, 10) || 20));
      const skip = (page - 1) * limit;

      // Build filter
      const filter: Record<string, unknown> = {};

      if (req.query.entityType) {
        filter.entityType = req.query.entityType as AuditEntityType;
      }

      if (req.query.entityId) {
        filter.entityId = req.query.entityId as string;
      }

      if (req.query.userId) {
        filter.userId = req.query.userId as string;
      }

      if (req.query.branchId) {
        filter.branchId = req.query.branchId as string;
      }

      // Date range filter
      if (req.query.from || req.query.to) {
        const timestampFilter: Record<string, Date> = {};
        if (req.query.from) {
          timestampFilter.$gte = new Date(req.query.from as string);
        }
        if (req.query.to) {
          timestampFilter.$lte = new Date(req.query.to as string);
        }
        filter.timestamp = timestampFilter;
      }

      // Apply branch isolation: non-admin users only see their branch's logs
      const user = req.user!;
      withBranchScope(filter, user);

      const [logs, total] = await Promise.all([
        AuditLog.find(filter)
          .sort({ timestamp: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        AuditLog.countDocuments(filter),
      ]);

      sendPaginated<IAuditLogDocument>(
        res,
        req,
        logs as unknown as IAuditLogDocument[],
        total,
        page,
        limit
      );
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/audit-logs/request/:requestId
   * Get all audit log entries for a specific request.
   * Non-admin users only see logs for their branch.
   */
  async getByRequestId(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { requestId } = req.params;

      if (!requestId) {
        sendError(res, req, 'requestId is required', 400);
        return;
      }

      // Build filter with branch isolation
      const filter: Record<string, unknown> = { requestId };
      const user = req.user!;
      withBranchScope(filter, user);

      const logs = await AuditLog.find(filter)
        .sort({ timestamp: -1 })
        .lean();

      sendSuccess(res, req, logs);
    } catch (error) {
      next(error);
    }
  },
};

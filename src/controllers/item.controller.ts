import { Request, Response, NextFunction } from 'express';
import { createItemSchema, updateItemSchema } from '../validators/item.validator';
import { itemService } from '../services/item.service';
import { auditService } from '../services/audit.service';
import { computeDiff } from '../utils/diff';
import { sendSuccess, sendError, sendPaginated } from '../utils/response';
import { IItemDocument } from '../models';

/**
 * Safely extracts a route param as a string.
 * Express v5 params can be string | string[].
 */
function param(req: Request, name: string): string {
  const val = req.params[name];
  return Array.isArray(val) ? val[0] : (val ?? '');
}

export const itemController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = createItemSchema.safeParse(req.body);
      if (!parseResult.success) {
        const messages = parseResult.error.issues.map((issue) => issue.message).join(', ');
        sendError(res, req, messages, 422);
        return;
      }

      const branchId = param(req, 'branchId');
      const result = await itemService.create(branchId, parseResult.data);

      if (!result.success || !result.data) {
        sendError(res, req, result.error ?? 'Failed to create item', result.statusCode);
        return;
      }

      // Audit log
      const user = req.user!;
      await auditService.logCreate(
        user.id,
        user.name,
        result.data.toJSON(),
        'ITEM',
        result.data.name,
        branchId,
        req.requestId,
        undefined,
        undefined,
        undefined,
        user.role
      );

      sendSuccess(res, req, result.data, 201, 'Item created successfully');
    } catch (error) {
      next(error);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const branchId = param(req, 'branchId');
      const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string, 10) || 20));
      const category = req.query.category as string | undefined;
      const brand = req.query.brand as string | undefined;

      const result = await itemService.list(branchId, { page, limit }, { category, brand });

      if (!result.success || !result.data) {
        sendError(res, req, result.error ?? 'Failed to list items', result.statusCode);
        return;
      }

      sendPaginated<IItemDocument>(
        res,
        req,
        result.data.items,
        result.data.total,
        result.data.page,
        result.data.limit
      );
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const branchId = param(req, 'branchId');
      const id = param(req, 'id');
      const result = await itemService.getById(branchId, id);

      if (!result.success || !result.data) {
        sendError(res, req, result.error ?? 'Item not found', result.statusCode);
        return;
      }

      sendSuccess(res, req, result.data);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = updateItemSchema.safeParse(req.body);
      if (!parseResult.success) {
        const messages = parseResult.error.issues.map((issue) => issue.message).join(', ');
        sendError(res, req, messages, 422);
        return;
      }

      const branchId = param(req, 'branchId');
      const id = param(req, 'id');
      const result = await itemService.update(branchId, id, parseResult.data);

      if (!result.success || !result.data) {
        sendError(res, req, result.error ?? 'Failed to update item', result.statusCode);
        return;
      }

      // Compute diff for audit
      const oldDoc = result.data.oldItem as unknown as Record<string, unknown>;
      const newDoc = result.data.item.toJSON() as unknown as Record<string, unknown>;
      const changes = computeDiff(oldDoc, newDoc, ['name', 'brand', 'category', 'productCode']);

      if (changes.length > 0) {
        const user = req.user!;
        await auditService.logUpdate(
          user.id,
          user.name,
          'ITEM',
          id,
          result.data.item.name,
          branchId,
          changes,
          req.requestId,
          undefined,
          undefined,
          undefined,
          user.role
        );
      }

      sendSuccess(res, req, result.data.item, 200, 'Item updated successfully');
    } catch (error) {
      next(error);
    }
  },

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const branchId = param(req, 'branchId');
      const id = param(req, 'id');
      const result = await itemService.delete(branchId, id);

      if (!result.success || !result.data) {
        sendError(res, req, result.error ?? 'Failed to delete item', result.statusCode);
        return;
      }

      // Audit log
      const user = req.user!;
      await auditService.logDelete(
        user.id,
        user.name,
        result.data.toJSON(),
        'ITEM',
        result.data.name,
        branchId,
        req.requestId,
        undefined,
        undefined,
        undefined,
        user.role
      );

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};

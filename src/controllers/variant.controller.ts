import { Request, Response, NextFunction } from 'express';
import {
  createVariantSchema,
  updateVariantSchema,
  updatePropertiesSchema,
  bulkUpdateSchema,
} from '../validators/variant.validator';
import { variantService } from '../services/variant.service';
import { auditService } from '../services/audit.service';
import { computeDiff } from '../utils/diff';
import { sendSuccess, sendError } from '../utils/response';
import { Item } from '../models';

/**
 * Safely extracts a route param as a string.
 * Express v5 params can be string | string[].
 */
function param(req: Request, name: string): string {
  const val = req.params[name];
  return Array.isArray(val) ? val[0] : (val ?? '');
}

export const variantController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = createVariantSchema.safeParse(req.body);
      if (!parseResult.success) {
        const messages = parseResult.error.issues.map((issue) => issue.message).join(', ');
        sendError(res, req, messages, 422);
        return;
      }

      const itemId = param(req, 'itemId');
      const result = await variantService.create(itemId, parseResult.data);

      if (!result.success || !result.data) {
        sendError(res, req, result.error ?? 'Failed to create variant', result.statusCode);
        return;
      }

      // Get parent item for audit context
      const item = await Item.findById(itemId);
      const user = req.user!;
      const branchId = item ? item.branchId.toString() : '';

      await auditService.logCreate(
        user.id,
        user.name,
        result.data.toJSON(),
        'VARIANT',
        result.data.variantName,
        branchId,
        req.requestId,
        undefined,
        undefined,
        undefined,
        user.role
      );

      sendSuccess(res, req, result.data, 201, 'Variant created successfully');
    } catch (error) {
      next(error);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const itemId = param(req, 'itemId');
      const result = await variantService.list(itemId);

      if (!result.success || !result.data) {
        sendError(res, req, result.error ?? 'Failed to list variants', result.statusCode);
        return;
      }

      sendSuccess(res, req, result.data);
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const itemId = param(req, 'itemId');
      const id = param(req, 'id');
      const result = await variantService.getById(itemId, id);

      if (!result.success || !result.data) {
        sendError(res, req, result.error ?? 'Variant not found', result.statusCode);
        return;
      }

      sendSuccess(res, req, result.data);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = updateVariantSchema.safeParse(req.body);
      if (!parseResult.success) {
        const messages = parseResult.error.issues.map((issue) => issue.message).join(', ');
        sendError(res, req, messages, 422);
        return;
      }

      const itemId = param(req, 'itemId');
      const id = param(req, 'id');
      const result = await variantService.update(itemId, id, parseResult.data);

      if (!result.success || !result.data) {
        sendError(res, req, result.error ?? 'Failed to update variant', result.statusCode);
        return;
      }

      // Compute diff for audit
      const oldDoc = result.data.oldVariant as unknown as Record<string, unknown>;
      const newDoc = result.data.variant.toJSON() as unknown as Record<string, unknown>;
      const changes = computeDiff(oldDoc, newDoc, ['variantName', 'sellingPrice', 'costPrice', 'quantity']);

      // Also track property changes if properties were in the update
      if (parseResult.data.properties) {
        const oldProperties = oldDoc.properties as Record<string, string> | undefined;
        for (const [key, value] of Object.entries(parseResult.data.properties)) {
          const oldPropValue = oldProperties ? (oldProperties[key] ?? null) : null;
          if (oldPropValue !== value) {
            changes.push({
              attribute: `properties.${key}`,
              oldValue: oldPropValue,
              newValue: value,
            });
          }
        }
      }

      if (changes.length > 0) {
        const item = await Item.findById(itemId);
        const user = req.user!;
        const branchId = item ? item.branchId.toString() : '';

        await auditService.logUpdate(
          user.id,
          user.name,
          'VARIANT',
          id,
          result.data.variant.variantName,
          branchId,
          changes,
          req.requestId,
          itemId,
          item?.name,
          undefined,
          user.role
        );
      }

      sendSuccess(res, req, result.data.variant, 200, 'Variant updated successfully');
    } catch (error) {
      next(error);
    }
  },

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const itemId = param(req, 'itemId');
      const id = param(req, 'id');
      const result = await variantService.delete(itemId, id);

      if (!result.success || !result.data) {
        sendError(res, req, result.error ?? 'Failed to delete variant', result.statusCode);
        return;
      }

      const item = await Item.findById(itemId);
      const user = req.user!;
      const branchId = item ? item.branchId.toString() : '';

      await auditService.logDelete(
        user.id,
        user.name,
        result.data.toJSON(),
        'VARIANT',
        result.data.variantName,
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

  async updateProperties(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = updatePropertiesSchema.safeParse(req.body);
      if (!parseResult.success) {
        const messages = parseResult.error.issues.map((issue) => issue.message).join(', ');
        sendError(res, req, messages, 422);
        return;
      }

      const itemId = param(req, 'itemId');
      const id = param(req, 'id');
      const result = await variantService.updateProperties(itemId, id, parseResult.data);

      if (!result.success || !result.data) {
        sendError(res, req, result.error ?? 'Failed to update properties', result.statusCode);
        return;
      }

      // Audit each property change individually
      const item = await Item.findById(itemId);
      const user = req.user!;
      const branchId = item ? item.branchId.toString() : '';

      for (const change of result.data.propertyChanges) {
        await auditService.logUpdate(
          user.id,
          user.name,
          'VARIANT_PROPERTY',
          id,
          result.data.variant.variantName,
          branchId,
          [change],
          req.requestId,
          itemId,
          item?.name,
          undefined,
          user.role
        );
      }

      sendSuccess(res, req, result.data.variant, 200, 'Properties updated successfully');
    } catch (error) {
      next(error);
    }
  },

  async removeProperty(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const itemId = param(req, 'itemId');
      const id = param(req, 'id');
      const key = param(req, 'key');
      const result = await variantService.removeProperty(itemId, id, key);

      if (!result.success || !result.data) {
        sendError(res, req, result.error ?? 'Failed to remove property', result.statusCode);
        return;
      }

      // Audit the property removal
      const item = await Item.findById(itemId);
      const user = req.user!;
      const branchId = item ? item.branchId.toString() : '';

      await auditService.logUpdate(
        user.id,
        user.name,
        'VARIANT_PROPERTY',
        id,
        result.data.variant.variantName,
        branchId,
        [result.data.propertyChange],
        req.requestId,
        itemId,
        item?.name,
        undefined,
        user.role
      );

      sendSuccess(res, req, result.data.variant, 200, 'Property removed successfully');
    } catch (error) {
      next(error);
    }
  },

  async bulkUpdate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = bulkUpdateSchema.safeParse(req.body);
      if (!parseResult.success) {
        const messages = parseResult.error.issues.map((issue) => issue.message).join(', ');
        sendError(res, req, messages, 422);
        return;
      }

      const itemId = param(req, 'itemId');
      const result = await variantService.bulkUpdate(itemId, parseResult.data.updates);

      if (!result.success && !result.data) {
        sendError(res, req, result.error ?? 'Bulk update failed', result.statusCode);
        return;
      }

      // Audit each successful variant update individually
      if (result.data) {
        const item = await Item.findById(itemId);
        const user = req.user!;
        const branchId = item ? item.branchId.toString() : '';

        for (const entry of result.data.results) {
          if (entry.success && entry.changes && entry.changes.length > 0) {
            await auditService.logUpdate(
              user.id,
              user.name,
              'VARIANT',
              entry.variantId,
              entry.variantId, // using ID as name since we may not have the name readily
              branchId,
              entry.changes,
              req.requestId,
              itemId,
              item?.name,
              undefined,
              user.role
            );
          }
        }
      }

      if (!result.success) {
        // Transaction failed but we have partial result data
        sendError(res, req, result.error ?? 'Bulk update failed', result.statusCode);
        return;
      }

      sendSuccess(res, req, result.data, 200, 'Bulk update completed');
    } catch (error) {
      next(error);
    }
  },
};

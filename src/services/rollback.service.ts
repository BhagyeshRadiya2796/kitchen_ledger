import mongoose from 'mongoose';
import { AuditLog, IAuditLogDocument } from '../models/AuditLog.model';
import { Item } from '../models/Item.model';
import { Variant } from '../models/Variant.model';
import { auditService } from './audit.service';
import { IRollbackResult, IRollbackConflict, AuditEntityType } from '../types';

/**
 * Converts a stored string value back to the appropriate type for a field.
 */
function coerceValue(attribute: string, value: string | null): unknown {
  if (value === null || value === undefined) return null;

  // Numeric fields
  const numericFields = ['sellingPrice', 'costPrice', 'quantity'];
  if (numericFields.includes(attribute)) {
    return Number(value);
  }

  return value;
}

/**
 * Gets the current value of a field on an entity.
 */
function getCurrentValue(doc: Record<string, unknown>, attribute: string): string | null {
  if (attribute.startsWith('properties.')) {
    const key = attribute.slice(11);
    const props = doc.properties;
    if (props instanceof Map) {
      const val = props.get(key);
      return val !== undefined ? String(val) : null;
    }
    if (typeof props === 'object' && props !== null) {
      const val = (props as Record<string, unknown>)[key];
      return val !== undefined && val !== null ? String(val) : null;
    }
    return null;
  }

  const val = doc[attribute];
  if (val === null || val === undefined) return null;
  return String(val);
}

export const rollbackService = {
  /**
   * Rollback a single audit log entry.
   */
  async rollbackSingleLog(
    logId: string,
    userId: string,
    userName: string,
    requestId: string,
    force: boolean = false
  ): Promise<IRollbackResult> {
    const log = await AuditLog.findById(logId);

    if (!log) {
      return { success: false, rolledBack: 0, conflicts: [{ logId, attribute: '', expectedValue: null, actualValue: 'Log not found' }] };
    }

    return rollbackSingleEntry(log, userId, userName, requestId, force);
  },

  /**
   * Rollback all changes from a specific request (in reverse chronological order).
   */
  async rollbackRequest(
    targetRequestId: string,
    userId: string,
    userName: string,
    requestId: string,
    force: boolean = false
  ): Promise<IRollbackResult> {
    const logs = await AuditLog.find({ requestId: targetRequestId }).sort({ timestamp: -1 });

    if (logs.length === 0) {
      return { success: false, rolledBack: 0, conflicts: [{ logId: targetRequestId, attribute: '', expectedValue: null, actualValue: 'No logs found for this requestId' }] };
    }

    const result: IRollbackResult = { success: true, rolledBack: 0, conflicts: [] };

    // Apply in reverse chronological order (already sorted desc)
    for (const log of logs) {
      const entryResult = await rollbackSingleEntry(log, userId, userName, requestId, force);
      result.rolledBack += entryResult.rolledBack;
      result.conflicts.push(...entryResult.conflicts);
      if (!entryResult.success && !force) {
        result.success = false;
      }
    }

    if (result.conflicts.length > 0 && !force) {
      result.success = false;
    }

    return result;
  },

  /**
   * Rollback an entity to a point-in-time by reverting all changes after the target timestamp.
   */
  async rollbackToPoint(
    entityType: AuditEntityType,
    entityId: string,
    targetTimestamp: string,
    userId: string,
    userName: string,
    requestId: string,
    force: boolean = false
  ): Promise<IRollbackResult> {
    // Get all logs after the target timestamp for this entity, in reverse order
    const logs = await AuditLog.find({
      $or: [
        { entityId, entityType },
        { parentEntityId: entityId },
      ],
      timestamp: { $gt: new Date(targetTimestamp) },
    }).sort({ timestamp: -1 });

    if (logs.length === 0) {
      return { success: true, rolledBack: 0, conflicts: [] };
    }

    const result: IRollbackResult = { success: true, rolledBack: 0, conflicts: [] };

    for (const log of logs) {
      const entryResult = await rollbackSingleEntry(log, userId, userName, requestId, force);
      result.rolledBack += entryResult.rolledBack;
      result.conflicts.push(...entryResult.conflicts);
      if (!entryResult.success && !force) {
        result.success = false;
      }
    }

    if (result.conflicts.length > 0 && !force) {
      result.success = false;
    }

    return result;
  },
};

/**
 * Rolls back a single audit log entry.
 */
async function rollbackSingleEntry(
  log: IAuditLogDocument,
  userId: string,
  userName: string,
  requestId: string,
  force: boolean
): Promise<IRollbackResult> {
  const logId = log._id ? (log._id as mongoose.Types.ObjectId).toString() : '';
  const conflicts: IRollbackConflict[] = [];

  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    if (log.action === 'CREATE') {
      // Rollback CREATE -> Delete the entity
      const deleted = await deleteEntity(
        log.entityType as AuditEntityType,
        log.entityId,
        session
      );
      if (!deleted) {
        conflicts.push({
          logId,
          attribute: '',
          expectedValue: 'exists',
          actualValue: 'Entity not found (may already be deleted)',
        });
        await session.abortTransaction();
        return { success: force, rolledBack: force ? 0 : 0, conflicts };
      }

      // Log the rollback as a DELETE
      await auditService.logDelete(
        userId,
        userName,
        deleted,
        log.entityType,
        log.entityName,
        log.branchId,
        requestId,
        log.parentEntityId,
        log.parentEntityName,
        { rollbackOf: logId }
      );

      await session.commitTransaction();
      return { success: true, rolledBack: 1, conflicts: [] };
    }

    if (log.action === 'DELETE') {
      // Rollback DELETE -> Recreate the entity with stored values
      const recreated = await recreateEntity(
        log.entityType as AuditEntityType,
        log.entityId,
        log.changes,
        log.parentEntityId,
        session
      );

      if (!recreated) {
        conflicts.push({
          logId,
          attribute: '',
          expectedValue: null,
          actualValue: 'Failed to recreate entity',
        });
        await session.abortTransaction();
        return { success: false, rolledBack: 0, conflicts };
      }

      // Log the rollback as a CREATE
      await auditService.logCreate(
        userId,
        userName,
        recreated,
        log.entityType,
        log.entityName,
        log.branchId,
        requestId,
        log.parentEntityId,
        log.parentEntityName,
        { rollbackOf: logId }
      );

      await session.commitTransaction();
      return { success: true, rolledBack: 1, conflicts: [] };
    }

    if (log.action === 'UPDATE') {
      // Rollback UPDATE -> Set attributes back to oldValue
      const entity = await findEntity(
        log.entityType as AuditEntityType,
        log.entityId
      );

      if (!entity) {
        conflicts.push({
          logId,
          attribute: '',
          expectedValue: 'exists',
          actualValue: 'Entity not found',
        });
        await session.abortTransaction();
        return { success: false, rolledBack: 0, conflicts };
      }

      const entityObj = entity.toObject() as unknown as Record<string, unknown>;

      // Check conflicts: ensure current values match expected (log.newValue)
      if (!force) {
        for (const change of log.changes) {
          const currentVal = getCurrentValue(entityObj, change.attribute);
          const expectedVal = change.newValue;
          if (currentVal !== expectedVal) {
            conflicts.push({
              logId,
              attribute: change.attribute,
              expectedValue: expectedVal,
              actualValue: currentVal,
            });
          }
        }

        if (conflicts.length > 0) {
          await session.abortTransaction();
          return { success: false, rolledBack: 0, conflicts };
        }
      }

      // Apply rollback: set each attribute to its oldValue
      const updateOps: Record<string, unknown> = {};
      const unsetOps: Record<string, unknown> = {};

      for (const change of log.changes) {
        if (change.attribute.startsWith('properties.')) {
          if (change.oldValue === null) {
            // Property was added in the original operation; remove it
            unsetOps[change.attribute] = '';
          } else {
            updateOps[change.attribute] = change.oldValue;
          }
        } else {
          if (change.oldValue === null) {
            unsetOps[change.attribute] = '';
          } else {
            updateOps[change.attribute] = coerceValue(change.attribute, change.oldValue);
          }
        }
      }

      const updateQuery: Record<string, unknown> = {};
      if (Object.keys(updateOps).length > 0) {
        updateQuery.$set = updateOps;
      }
      if (Object.keys(unsetOps).length > 0) {
        updateQuery.$unset = unsetOps;
      }

      if (Object.keys(updateQuery).length > 0) {
        await updateEntity(
          log.entityType as AuditEntityType,
          log.entityId,
          updateQuery,
          session
        );
      }

      // Create rollback audit log (changes are reversed)
      const reversedChanges = log.changes.map((c) => ({
        attribute: c.attribute,
        oldValue: c.newValue,
        newValue: c.oldValue,
      }));

      await auditService.logUpdate(
        userId,
        userName,
        log.entityType,
        log.entityId,
        log.entityName,
        log.branchId,
        reversedChanges,
        requestId,
        log.parentEntityId,
        log.parentEntityName,
        { rollbackOf: logId }
      );

      await session.commitTransaction();
      return { success: true, rolledBack: 1, conflicts: [] };
    }

    await session.abortTransaction();
    return { success: false, rolledBack: 0, conflicts: [] };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * Find an entity by type and ID.
 */
async function findEntity(entityType: AuditEntityType, entityId: string) {
  switch (entityType) {
    case 'ITEM':
      return Item.findById(entityId);
    case 'VARIANT':
    case 'VARIANT_PROPERTY':
      return Variant.findById(entityId);
    default:
      return null;
  }
}

/**
 * Delete an entity by type and ID.
 */
async function deleteEntity(
  entityType: AuditEntityType,
  entityId: string,
  session: mongoose.ClientSession
) {
  switch (entityType) {
    case 'ITEM': {
      const item = await Item.findByIdAndDelete(entityId, { session });
      if (item) {
        // Also delete associated variants
        await Variant.deleteMany({ itemId: entityId }, { session });
      }
      return item ? item.toJSON() : null;
    }
    case 'VARIANT':
    case 'VARIANT_PROPERTY': {
      const variant = await Variant.findByIdAndDelete(entityId, { session });
      return variant ? variant.toJSON() : null;
    }
    default:
      return null;
  }
}

/**
 * Recreate an entity from audit log changes (used for DELETE rollback).
 */
async function recreateEntity(
  entityType: AuditEntityType,
  entityId: string,
  changes: { attribute: string; oldValue: string | null; newValue: string | null }[],
  parentEntityId: string | undefined,
  session: mongoose.ClientSession
) {
  // For DELETE logs, oldValue has the original value (before deletion)
  const fields: Record<string, unknown> = {};
  const properties: Record<string, string> = {};

  for (const change of changes) {
    if (change.attribute.startsWith('properties.')) {
      const key = change.attribute.slice(11);
      if (change.oldValue !== null) {
        properties[key] = change.oldValue;
      }
    } else {
      if (change.oldValue !== null) {
        fields[change.attribute] = coerceValue(change.attribute, change.oldValue);
      }
    }
  }

  switch (entityType) {
    case 'ITEM': {
      const item = new Item({
        _id: entityId,
        ...fields,
      });
      await item.save({ session });
      return item.toJSON();
    }
    case 'VARIANT':
    case 'VARIANT_PROPERTY': {
      const variant = new Variant({
        _id: entityId,
        itemId: parentEntityId,
        properties,
        ...fields,
      });
      await variant.save({ session });
      return variant.toJSON();
    }
    default:
      return null;
  }
}

/**
 * Update an entity by type and ID with a MongoDB update query.
 */
async function updateEntity(
  entityType: AuditEntityType,
  entityId: string,
  updateQuery: Record<string, unknown>,
  session: mongoose.ClientSession
) {
  switch (entityType) {
    case 'ITEM':
      return Item.findByIdAndUpdate(entityId, updateQuery, { session, new: true });
    case 'VARIANT':
    case 'VARIANT_PROPERTY':
      return Variant.findByIdAndUpdate(entityId, updateQuery, { session, new: true });
    default:
      return null;
  }
}

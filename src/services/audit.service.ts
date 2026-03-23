import { AuditLog } from '../models/AuditLog.model';
import { AuditAction, AuditEntityType, IAttributeChange, UserRole } from '../types';
import { extractAllFields } from '../utils/diff';

// Fields to track for each entity type
const ITEM_FIELDS = ['name', 'brand', 'category', 'productCode', 'branchId'];
const VARIANT_FIELDS = ['variantName', 'sellingPrice', 'costPrice', 'quantity'];

/**
 * Gets trackable fields and the entity name depending on entity type.
 */
function getEntityFields(entityType: AuditEntityType): string[] {
  switch (entityType) {
    case 'ITEM':
      return ITEM_FIELDS;
    case 'VARIANT':
      return VARIANT_FIELDS;
    case 'VARIANT_PROPERTY':
      return [];
    default:
      return [];
  }
}

/**
 * Converts a Mongoose document (or plain object) to a plain record for diffing.
 */
function toPlainObject(entity: unknown): Record<string, unknown> {
  if (!entity) return {};

  // If it has a toObject method (Mongoose doc), use it
  if (typeof (entity as Record<string, unknown>).toObject === 'function') {
    return (entity as { toObject: () => Record<string, unknown> }).toObject();
  }

  // If it has a toJSON method
  if (typeof (entity as Record<string, unknown>).toJSON === 'function') {
    return (entity as { toJSON: () => Record<string, unknown> }).toJSON();
  }

  return entity as Record<string, unknown>;
}

/**
 * Merges user role into audit metadata.
 */
function withRoleMetadata(
  userRole?: UserRole,
  existingMetadata?: Record<string, unknown>
): Record<string, unknown> | undefined {
  if (!userRole && !existingMetadata) return undefined;
  return {
    ...(existingMetadata || {}),
    ...(userRole ? { userRole } : {}),
  };
}

interface IBulkOperation {
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
  entityName: string;
  branchId: string;
  changes: IAttributeChange[];
  parentEntityId?: string;
  parentEntityName?: string;
}

export const auditService = {
  /**
   * Log a CREATE operation. Captures all initial values as changes.
   */
  async logCreate(
    userId: string,
    userName: string,
    entity: unknown,
    entityType: AuditEntityType | string,
    entityName: string,
    branchId: string,
    requestId: string,
    parentEntityId?: string,
    parentEntityName?: string,
    metadata?: Record<string, unknown>,
    userRole?: UserRole
  ): Promise<void> {
    const plainEntity = toPlainObject(entity);
    const fields = getEntityFields(entityType as AuditEntityType);
    const changes = extractAllFields(plainEntity, fields, 'create');

    // For variants, also log properties map entries
    if (entityType === 'VARIANT' && plainEntity.properties) {
      const props = plainEntity.properties;
      if (props instanceof Map) {
        props.forEach((v: string, k: string) => {
          changes.push({
            attribute: `properties.${k}`,
            oldValue: null,
            newValue: String(v),
          });
        });
      } else if (typeof props === 'object') {
        for (const [k, v] of Object.entries(props as Record<string, string>)) {
          changes.push({
            attribute: `properties.${k}`,
            oldValue: null,
            newValue: String(v),
          });
        }
      }
    }

    const entityId = plainEntity.id
      ? String(plainEntity.id)
      : plainEntity._id
        ? String(plainEntity._id)
        : '';

    await AuditLog.create({
      userId,
      userName,
      action: 'CREATE' as AuditAction,
      entityType: entityType as AuditEntityType,
      entityId,
      entityName,
      parentEntityId,
      parentEntityName,
      branchId,
      changes,
      metadata: withRoleMetadata(userRole, metadata),
      requestId,
      timestamp: new Date(),
    });
  },

  /**
   * Log an UPDATE operation. Accepts pre-computed changes.
   */
  async logUpdate(
    userId: string,
    userName: string,
    entityType: AuditEntityType | string,
    entityId: string,
    entityName: string,
    branchId: string,
    changes: IAttributeChange[],
    requestId: string,
    parentEntityId?: string,
    parentEntityName?: string,
    metadata?: Record<string, unknown>,
    userRole?: UserRole
  ): Promise<void> {
    // Only log if there are actual changes
    if (changes.length === 0) return;

    await AuditLog.create({
      userId,
      userName,
      action: 'UPDATE' as AuditAction,
      entityType: entityType as AuditEntityType,
      entityId,
      entityName,
      parentEntityId,
      parentEntityName,
      branchId,
      changes,
      metadata: withRoleMetadata(userRole, metadata),
      requestId,
      timestamp: new Date(),
    });
  },

  /**
   * Log a DELETE operation. Captures all final values as changes.
   */
  async logDelete(
    userId: string,
    userName: string,
    entity: unknown,
    entityType: AuditEntityType | string,
    entityName: string,
    branchId: string,
    requestId: string,
    parentEntityId?: string,
    parentEntityName?: string,
    metadata?: Record<string, unknown>,
    userRole?: UserRole
  ): Promise<void> {
    const plainEntity = toPlainObject(entity);
    const fields = getEntityFields(entityType as AuditEntityType);
    const changes = extractAllFields(plainEntity, fields, 'delete');

    // For variants, also log properties map entries
    if (entityType === 'VARIANT' && plainEntity.properties) {
      const props = plainEntity.properties;
      if (props instanceof Map) {
        props.forEach((v: string, k: string) => {
          changes.push({
            attribute: `properties.${k}`,
            oldValue: String(v),
            newValue: null,
          });
        });
      } else if (typeof props === 'object') {
        for (const [k, v] of Object.entries(props as Record<string, string>)) {
          changes.push({
            attribute: `properties.${k}`,
            oldValue: String(v),
            newValue: null,
          });
        }
      }
    }

    const entityId = plainEntity.id
      ? String(plainEntity.id)
      : plainEntity._id
        ? String(plainEntity._id)
        : '';

    await AuditLog.create({
      userId,
      userName,
      action: 'DELETE' as AuditAction,
      entityType: entityType as AuditEntityType,
      entityId,
      entityName,
      parentEntityId,
      parentEntityName,
      branchId,
      changes,
      metadata: withRoleMetadata(userRole, metadata),
      requestId,
      timestamp: new Date(),
    });
  },

  /**
   * Log multiple operations in bulk (e.g., bulk variant updates).
   * All operations share the same requestId.
   */
  async logBulkOperation(
    userId: string,
    userName: string,
    operations: IBulkOperation[],
    requestId: string,
    userRole?: UserRole
  ): Promise<void> {
    if (operations.length === 0) return;

    const roleMetadata = withRoleMetadata(userRole);

    const docs = operations
      .filter((op) => op.changes.length > 0)
      .map((op) => ({
        userId,
        userName,
        action: op.action,
        entityType: op.entityType,
        entityId: op.entityId,
        entityName: op.entityName,
        parentEntityId: op.parentEntityId,
        parentEntityName: op.parentEntityName,
        branchId: op.branchId,
        changes: op.changes,
        metadata: roleMetadata,
        requestId,
        timestamp: new Date(),
      }));

    if (docs.length > 0) {
      await AuditLog.insertMany(docs);
    }
  },
};

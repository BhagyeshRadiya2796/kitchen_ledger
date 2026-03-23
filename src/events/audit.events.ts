import { IAttributeChange } from '../types';

// ─── Audit Event Types ──────────────────────────────────────

export type AuditEventType =
  | 'ENTITY_CREATED'
  | 'ENTITY_UPDATED'
  | 'ENTITY_DELETED';

export interface AuditEventPayload {
  userId: string;
  userName: string;
  entityType: string;
  entityId: string;
  entityName: string;
  branchId: string;
  changes: IAttributeChange[];
  requestId: string;
  timestamp: Date;
  parentEntityId?: string;
  parentEntityName?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Full audit event combining type and payload.
 */
export interface AuditEvent {
  type: AuditEventType;
  payload: AuditEventPayload;
}

/**
 * Map of event names to their payload types for type-safe EventEmitter.
 */
export interface AuditEventMap {
  ENTITY_CREATED: AuditEventPayload;
  ENTITY_UPDATED: AuditEventPayload;
  ENTITY_DELETED: AuditEventPayload;
}

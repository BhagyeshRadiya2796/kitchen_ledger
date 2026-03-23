import { eventBus } from '../events/eventBus';
import {
  AuditEventPayload,
  AuditEventType,
} from '../events/audit.events';
import { IAttributeChange } from '../types';

// ─── Audit Event Emitter ────────────────────────────────────

/**
 * Wraps audit operations as events emitted on the EventBus.
 *
 * When `AUDIT_MODE=async`, the audit service delegates to this
 * module instead of writing directly to MongoDB. This decouples
 * the request path from audit persistence — the EventBus handler
 * writes to MongoDB asynchronously.
 *
 * NOTE: In async mode, audit logs may lag slightly behind the
 * actual changes. This is an intentional trade-off for lower
 * request latency and better fault isolation.
 */

/**
 * Emit a raw audit event onto the event bus.
 */
export function emitAuditEvent(
  type: AuditEventType,
  payload: AuditEventPayload
): void {
  eventBus.emit(type, payload);
}

/**
 * Emit an ENTITY_CREATED audit event.
 */
export function emitEntityCreated(params: {
  userId: string;
  userName: string;
  entityType: string;
  entityId: string;
  entityName: string;
  branchId: string;
  changes: IAttributeChange[];
  requestId: string;
  metadata?: Record<string, unknown>;
}): void {
  const payload: AuditEventPayload = {
    ...params,
    timestamp: new Date(),
  };
  emitAuditEvent('ENTITY_CREATED', payload);
}

/**
 * Emit an ENTITY_UPDATED audit event.
 */
export function emitEntityUpdated(params: {
  userId: string;
  userName: string;
  entityType: string;
  entityId: string;
  entityName: string;
  branchId: string;
  changes: IAttributeChange[];
  requestId: string;
  parentEntityId?: string;
  parentEntityName?: string;
  metadata?: Record<string, unknown>;
}): void {
  const payload: AuditEventPayload = {
    ...params,
    timestamp: new Date(),
  };
  emitAuditEvent('ENTITY_UPDATED', payload);
}

/**
 * Emit an ENTITY_DELETED audit event.
 */
export function emitEntityDeleted(params: {
  userId: string;
  userName: string;
  entityType: string;
  entityId: string;
  entityName: string;
  branchId: string;
  changes: IAttributeChange[];
  requestId: string;
  metadata?: Record<string, unknown>;
}): void {
  const payload: AuditEventPayload = {
    ...params,
    timestamp: new Date(),
  };
  emitAuditEvent('ENTITY_DELETED', payload);
}

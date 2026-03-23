import { AuditEventPayload, AuditEventType } from '../audit.events';
import { AuditLog } from '../../models/AuditLog.model';
import { DeadLetterQueue } from '../../models/DeadLetterQueue.model';
import { AuditAction } from '../../types';
import { eventBus } from '../eventBus';

// ─── Event Type → AuditAction Mapping ───────────────────────

const EVENT_TO_ACTION: Record<AuditEventType, AuditAction> = {
  ENTITY_CREATED: 'CREATE',
  ENTITY_UPDATED: 'UPDATE',
  ENTITY_DELETED: 'DELETE',
};

// ─── Audit Log Handler ──────────────────────────────────────

/**
 * Persists audit event payloads to MongoDB via the AuditLog model.
 *
 * Error handling strategy:
 * - On failure, the event is saved to the dead-letter queue
 *   (`audit_log_failures` collection) so it can be retried later.
 * - Errors are logged but NEVER re-thrown — the handler must not
 *   crash the application.
 */
async function handleAuditEvent(
  eventType: AuditEventType,
  payload: AuditEventPayload
): Promise<void> {
  try {
    const action = EVENT_TO_ACTION[eventType];

    await AuditLog.create({
      userId: payload.userId,
      userName: payload.userName,
      action,
      entityType: payload.entityType,
      entityId: payload.entityId,
      entityName: payload.entityName,
      branchId: payload.branchId,
      changes: payload.changes,
      requestId: payload.requestId,
      timestamp: payload.timestamp,
      parentEntityId: payload.parentEntityId,
      parentEntityName: payload.parentEntityName,
      metadata: payload.metadata,
    });

    console.log(
      `[AuditLogHandler] Persisted ${action} for ${payload.entityType}:${payload.entityId}`
    );
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    const errStack = error instanceof Error ? error.stack : undefined;

    console.error(
      `[AuditLogHandler] Failed to persist ${eventType} for ` +
        `${payload.entityType}:${payload.entityId}: ${errMsg}`
    );

    // Save to dead-letter queue so the event is not lost
    await saveToDeadLetterQueue(eventType, payload, errMsg, errStack);
  }
}

/**
 * Saves a failed event to the dead-letter queue for later retry.
 */
async function saveToDeadLetterQueue(
  eventType: AuditEventType,
  payload: AuditEventPayload,
  errorMessage: string,
  stack?: string
): Promise<void> {
  try {
    await DeadLetterQueue.create({
      eventType,
      payload: payload as unknown as Record<string, unknown>,
      error: errorMessage,
      stack,
      retryCount: 0,
      resolved: false,
    });

    console.warn(
      `[AuditLogHandler] Event saved to dead-letter queue: ${eventType} ` +
        `for ${payload.entityType}:${payload.entityId}`
    );
  } catch (dlqError) {
    // Last resort: log the full event payload so it is not silently lost
    console.error(
      '[AuditLogHandler] CRITICAL: Failed to save to dead-letter queue:',
      dlqError
    );
    console.error(
      '[AuditLogHandler] Lost event payload:',
      JSON.stringify({ eventType, payload }, null, 2)
    );
  }
}

// ─── Handler Registration ───────────────────────────────────

/**
 * Registers the audit log handler on the event bus for all
 * audit event types. Call this once at application startup.
 */
export function registerAuditLogHandler(): void {
  const eventTypes: AuditEventType[] = [
    'ENTITY_CREATED',
    'ENTITY_UPDATED',
    'ENTITY_DELETED',
  ];

  for (const eventType of eventTypes) {
    eventBus.on(eventType, (payload: AuditEventPayload) => {
      handleAuditEvent(eventType, payload);
    });
  }

  console.log(
    `[AuditLogHandler] Registered handlers for: ${eventTypes.join(', ')}`
  );
}

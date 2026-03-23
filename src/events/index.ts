import { env } from '../config/env';
import { registerAuditLogHandler } from './handlers/auditLog.handler';

// Re-export public API
export { eventBus } from './eventBus';
export type {
  AuditEventType,
  AuditEventPayload,
  AuditEvent,
  AuditEventMap,
} from './audit.events';

// ─── Event System Initialization ────────────────────────────

/**
 * Initializes the event bus and registers all event handlers.
 * Call this once during application startup.
 *
 * When `AUDIT_MODE=async`, the audit log handler is registered
 * to persist events emitted by the audit event emitter.
 * When `AUDIT_MODE=sync`, the event system is still initialized
 * but the audit service writes directly to MongoDB.
 */
export function initializeEventSystem(): void {
  const auditMode = env.AUDIT_MODE;

  console.log(`[Events] Initializing event system (AUDIT_MODE=${auditMode})`);

  // Always register the audit log handler so the event bus is
  // ready to process events if anything emits them. In sync mode
  // the handler simply won't receive events (since the audit
  // service writes directly), but it's harmless to have it
  // registered and it makes switching modes seamless.
  registerAuditLogHandler();

  console.log('[Events] Event system initialized successfully');
}

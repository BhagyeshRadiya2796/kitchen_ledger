import { EventEmitter } from 'events';
import { AuditEventMap, AuditEventPayload, AuditEventType } from './audit.events';

// ─── Typed Event Bus ────────────────────────────────────────

/**
 * A typed wrapper around Node.js EventEmitter that provides
 * type-safe event emission and subscription for audit events.
 *
 * NOTE: This is an in-process event bus. A production system
 * would use Redis Pub/Sub, RabbitMQ, or Apache Kafka for
 * distributed event processing and durability guarantees.
 */
class TypedEventBus {
  private emitter: EventEmitter;

  constructor() {
    this.emitter = new EventEmitter();
    // Allow a reasonable number of listeners per event type
    this.emitter.setMaxListeners(20);

    // Global error handler: failed listeners must NEVER crash the app
    this.emitter.on('error', (error: Error) => {
      console.error('[EventBus] Unhandled error in event listener:', error);
    });
  }

  /**
   * Subscribe to an audit event.
   */
  on<K extends keyof AuditEventMap>(
    event: K,
    listener: (payload: AuditEventMap[K]) => void | Promise<void>
  ): void {
    this.emitter.on(event, (payload: AuditEventMap[K]) => {
      try {
        const result = listener(payload);
        // If the listener returns a promise, catch async errors
        if (result && typeof result.catch === 'function') {
          result.catch((err: Error) => {
            console.error(
              `[EventBus] Async error in listener for "${event}":`,
              err
            );
          });
        }
      } catch (err) {
        console.error(
          `[EventBus] Sync error in listener for "${event}":`,
          err
        );
      }
    });
  }

  /**
   * Emit an audit event to all registered listeners.
   */
  emit<K extends keyof AuditEventMap>(
    event: K,
    payload: AuditEventMap[K]
  ): boolean {
    return this.emitter.emit(event, payload);
  }

  /**
   * Remove all listeners for a specific event, or all events if none specified.
   */
  removeAllListeners(event?: AuditEventType): void {
    if (event) {
      this.emitter.removeAllListeners(event);
    } else {
      this.emitter.removeAllListeners();
    }
  }

  /**
   * Get the number of listeners for a specific event.
   */
  listenerCount(event: AuditEventType): number {
    return this.emitter.listenerCount(event);
  }
}

// ─── Singleton Instance ─────────────────────────────────────

/**
 * Singleton event bus instance shared across the application.
 * All audit event emission and subscription goes through this.
 */
export const eventBus = new TypedEventBus();

// Re-export payload type for convenience
export type { AuditEventPayload };

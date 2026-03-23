# Task 08: [BONUS] Event-Driven Architecture for Logging

**Assignee:** Architect Teammate
**Priority:** Medium (Bonus)
**Estimated Time:** 1.5 hours
**Dependencies:** Task 05

---

## Objective

Refactor audit logging from synchronous (in-request) to an event-driven model using an in-process event emitter, decoupling the write path from the audit log persistence.

## Architecture

```
Controller → Service → emits AuditEvent → EventBus → AuditLogHandler → MongoDB
```

## Acceptance Criteria

- [ ] Create `src/events/eventBus.ts`:
  - Singleton EventEmitter (Node.js native or custom typed version)
  - Type-safe event definitions
  - Error handling (failed listeners should not crash the app)
- [ ] Define event types in `src/events/audit.events.ts`:
  ```typescript
  type AuditEvent = {
    type: 'ENTITY_CREATED' | 'ENTITY_UPDATED' | 'ENTITY_DELETED';
    payload: {
      userId: string;
      entityType: string;
      entityId: string;
      entityName: string;
      branchId: string;
      changes: IAttributeChange[];
      requestId: string;
      timestamp: Date;
    };
  };
  ```
- [ ] Create `src/events/handlers/auditLog.handler.ts`:
  - Listens to audit events and persists to MongoDB
  - Handles errors gracefully (log and continue, don't lose events)
  - Optional: batch writes for bulk operations
- [ ] Refactor `audit.service.ts` to emit events instead of writing directly
- [ ] Provide a config flag (`AUDIT_MODE=sync|async`) to switch between synchronous and event-driven modes
- [ ] Add error recovery: if event handler fails, log to a dead-letter queue (a separate MongoDB collection)

## Technical Notes

- Use Node.js `EventEmitter` for simplicity (no external message broker needed for this scope)
- This is an in-process event bus — acknowledge in README that a production system would use Redis Pub/Sub, RabbitMQ, or Kafka
- The async model means audit logs may lag slightly behind the actual changes — document this trade-off
- Dead-letter collection (`audit_log_failures`) stores events that couldn't be processed, with error details
- Tests should verify events are emitted and handled correctly

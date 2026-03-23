# Task 05: Audit Logging System

**Assignee:** Audit & Feed Teammate
**Priority:** Critical
**Estimated Time:** 2 hours
**Dependencies:** Task 01, Task 02

---

## Objective

Design and implement a comprehensive audit logging system that tracks all create, update, and delete operations on Items and Variants, capturing who did what, when, and what changed.

## Audit Log Schema

```typescript
interface IAuditLog {
  id: string;
  userId: string;
  userName: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  entityType: 'ITEM' | 'VARIANT' | 'VARIANT_PROPERTY';
  entityId: string;
  entityName: string;            // Human-readable name (e.g., "Chicken Burger")
  parentEntityId?: string;       // For variants → itemId; for properties → variantId
  parentEntityName?: string;     // For variants → item name
  branchId: string;
  changes: IAttributeChange[];
  metadata?: Record<string, any>; // Extra context (e.g., bulk operation ID)
  requestId: string;             // Groups changes from a single API request
  timestamp: Date;
}

interface IAttributeChange {
  attribute: string;
  oldValue: any;
  newValue: any;
}
```

## Acceptance Criteria

- [ ] Create `src/models/AuditLog.model.ts` with the schema above
- [ ] Create `src/services/audit.service.ts` with:
  - `logCreate(userId, entity, entityType, branchId)` — logs creation with all initial values
  - `logUpdate(userId, entity, entityType, changes, branchId)` — logs update with attribute diffs
  - `logDelete(userId, entity, entityType, branchId)` — logs deletion with all final values
  - `logBulkOperation(userId, operations[])` — logs multiple changes under one requestId
- [ ] Create `src/utils/diff.ts`:
  - `computeDiff(oldDoc, newDoc, fields[])` — compares two objects and returns `IAttributeChange[]`
  - Handle nested properties (Variant.properties Map)
  - Handle null → value (create) and value → null (delete) transitions
- [ ] Multiple attribute changes in a single request share the same `requestId`
- [ ] Define indexes:
  - `{ entityType: 1, entityId: 1, timestamp: -1 }`
  - `{ userId: 1, timestamp: -1 }`
  - `{ branchId: 1, timestamp: -1 }`
  - `{ requestId: 1 }`
  - `{ parentEntityId: 1, timestamp: -1 }`
  - `{ timestamp: -1 }` (for feed queries)
- [ ] Create query endpoints in `src/controllers/audit.controller.ts`:
  - `GET /api/audit-logs?entityType=&entityId=&userId=&from=&to=&page=&limit=`
  - `GET /api/audit-logs/:requestId` — get all changes from a single request

## Technical Notes

- **Synchronous vs Async logging:** Default to synchronous (within the same request). Document the trade-off in README (consistency vs latency). The event-driven bonus task will add async support.
- For UPDATE operations, only log attributes that actually changed (skip no-ops)
- `requestId` should be generated per API request (use a middleware to attach `req.requestId`)
- Store `oldValue` and `newValue` as strings for consistent comparison and display
- The diff utility is the heart of this system — test it thoroughly

# Task 07: [BONUS] Rollback Using Audit Logs

**Assignee:** Audit & Feed Teammate
**Priority:** Medium (Bonus)
**Estimated Time:** 1.5 hours
**Dependencies:** Task 05

---

## Objective

Implement a rollback mechanism that uses audit logs to revert entities to a previous state. Allow rollback of a single change, an entire request (requestId), or to a point-in-time.

## API Endpoints

| Method | Route                                         | Description                              |
|--------|-----------------------------------------------|------------------------------------------|
| POST   | `/api/audit-logs/:logId/rollback`             | Rollback a single audit log entry        |
| POST   | `/api/audit-logs/request/:requestId/rollback` | Rollback all changes from a request      |
| POST   | `/api/rollback/entity`                        | Rollback entity to a point-in-time       |

### Point-in-time Rollback Request Body

```json
{
  "entityType": "ITEM",
  "entityId": "item123",
  "targetTimestamp": "2025-01-15T10:00:00Z"
}
```

## Acceptance Criteria

- [ ] Create `src/services/rollback.service.ts` with:
  - `rollbackSingleLog(logId, userId)` — reverses one audit log entry
  - `rollbackRequest(requestId, userId)` — reverses all changes in a request (in reverse order)
  - `rollbackToPoint(entityType, entityId, timestamp, userId)` — replays all changes backward to reach the target state
- [ ] Each rollback operation creates its own audit log entries (meta: `{ rollbackOf: originalLogId }`)
- [ ] Validate rollback is possible:
  - Entity still exists (or was soft-deleted)
  - Current values match expected "newValue" from the log (conflict detection)
- [ ] Handle CREATE rollback → delete the entity
- [ ] Handle DELETE rollback → recreate the entity with the stored values
- [ ] Handle UPDATE rollback → set attributes back to oldValue
- [ ] Return rollback result: `{ success: boolean, rolledBack: number, conflicts: [] }`

## Technical Notes

- Rollback of a request with multiple changes must apply in **reverse chronological order**
- Use MongoDB transactions for atomicity
- Conflict detection: if `currentValue !== log.newValue`, the entity was modified after the logged change — flag as conflict and skip (or force with `?force=true`)
- Point-in-time rollback: gather all logs for the entity after the target timestamp, then rollback each in reverse order

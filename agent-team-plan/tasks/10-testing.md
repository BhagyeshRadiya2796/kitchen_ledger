# Task 10: Testing Suite

**Assignee:** QA Teammate
**Priority:** High
**Estimated Time:** 2 hours
**Dependencies:** Task 03, Task 04, Task 05, Task 06

---

## Objective

Write comprehensive tests covering the core functionality: CRUD operations, audit logging correctness, activity feed grouping, and edge cases.

## Test Structure

```
tests/
├── unit/
│   ├── diff.test.ts              # Diff utility tests
│   ├── summary.test.ts           # Summary generation tests
│   └── activityGrouping.test.ts  # Grouping logic tests
├── integration/
│   ├── item.test.ts              # Item CRUD + audit integration
│   ├── variant.test.ts           # Variant CRUD + audit integration
│   ├── bulkUpdate.test.ts        # Bulk operations
│   ├── auditLog.test.ts          # Audit log queries
│   └── activityFeed.test.ts      # Feed grouping & pagination
└── setup.ts                      # Test DB connection, cleanup
```

## Acceptance Criteria

### Unit Tests
- [ ] `diff.test.ts`:
  - Detects added, modified, and removed attributes
  - Handles nested properties (Variant Map)
  - Returns empty array for identical objects
  - Handles null/undefined values correctly
- [ ] `summary.test.ts`:
  - Generates correct summary for single variant price update
  - Generates correct summary for multi-variant price update (lists variant names)
  - Generates correct summary for multi-attribute update
  - Generates correct summary for create/delete operations
- [ ] `activityGrouping.test.ts`:
  - Groups events within 5-minute window
  - Does NOT group events from different users
  - Does NOT group events for different items
  - Does NOT group events outside 5-minute window
  - Handles edge case: event exactly at 5-minute boundary

### Integration Tests
- [ ] `item.test.ts`:
  - CRUD lifecycle (create → read → update → delete)
  - Validation errors return 422
  - Duplicate productCode returns 409
  - Non-existent branchId returns 404
- [ ] `variant.test.ts`:
  - CRUD lifecycle for variants
  - Property add/update/remove
  - Non-existent itemId returns 404
- [ ] `bulkUpdate.test.ts`:
  - Successful bulk update of 3 variants
  - Bulk update with one invalid ID (transaction rolls back all)
  - Audit logs created for each variant in bulk
- [ ] `auditLog.test.ts`:
  - Create operation logs all initial values
  - Update operation logs only changed attributes
  - Delete operation logs all final values
  - RequestId groups related changes
  - Pagination works correctly
- [ ] `activityFeed.test.ts`:
  - Feed returns grouped activities
  - Pagination with cursor/offset
  - Filter by branchId, userId, date range
  - Correct summary strings in response

## Technical Notes

- Use `mongodb-memory-server` for integration tests (in-memory MongoDB, no external dependency)
- Each test file should set up and tear down its own data (isolated tests)
- Use `supertest` for HTTP-level integration tests
- Test the exact audit log output format — this is a core deliverable
- Aim for >80% code coverage on services and utils

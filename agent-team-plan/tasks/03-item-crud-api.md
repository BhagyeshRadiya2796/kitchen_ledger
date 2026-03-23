# Task 03: Item CRUD API

**Assignee:** CRUD Teammate
**Priority:** High
**Estimated Time:** 1.5 hours
**Dependencies:** Task 01, Task 02

---

## Objective

Implement full CRUD endpoints for Items under a Branch, with input validation, proper error handling, and integration with the audit logging service.

## API Endpoints

| Method | Route                                | Description           |
|--------|--------------------------------------|-----------------------|
| POST   | `/api/branches/:branchId/items`      | Create a new item     |
| GET    | `/api/branches/:branchId/items`      | List items (paginated)|
| GET    | `/api/branches/:branchId/items/:id`  | Get item by ID        |
| PUT    | `/api/branches/:branchId/items/:id`  | Update an item        |
| DELETE | `/api/branches/:branchId/items/:id`  | Delete an item        |

## Acceptance Criteria

- [ ] Create `src/controllers/item.controller.ts`
- [ ] Create `src/services/item.service.ts` with business logic
- [ ] Create `src/routes/item.routes.ts`
- [ ] Implement Zod validation schemas in `src/validators/item.validator.ts`:
  - CreateItem: name (required), brand, category, productCode (required)
  - UpdateItem: partial of CreateItem (at least one field required)
- [ ] Pagination support on list endpoint: `?page=1&limit=20`
  - Return: `{ data: [], pagination: { page, limit, total, totalPages } }`
- [ ] Filter support: `?category=Burgers&brand=ChickenKing`
- [ ] Validate `branchId` exists before creating/updating
- [ ] Enforce unique `productCode` per branch
- [ ] Return proper HTTP status codes: 201 (create), 200 (read/update), 204 (delete), 404 (not found), 409 (conflict), 422 (validation)
- [ ] On create/update/delete, call the audit logging service (Task 05) to record the change
- [ ] Deleting an Item should cascade-delete its Variants (or soft-delete)

## Technical Notes

- Use `req.user` (mocked) to identify the user performing the action — create a simple auth middleware that injects a mock user
- Service layer should return typed results, not throw HTTP errors directly
- Controller handles HTTP concerns; service handles business logic

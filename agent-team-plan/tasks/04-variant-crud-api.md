# Task 04: Variant CRUD API (Including Properties & Bulk Updates)

**Assignee:** CRUD Teammate
**Priority:** High
**Estimated Time:** 2 hours
**Dependencies:** Task 01, Task 02, Task 03

---

## Objective

Implement full CRUD for Variants under an Item, including property management and bulk update support.

## API Endpoints

| Method | Route                                                          | Description                    |
|--------|----------------------------------------------------------------|--------------------------------|
| POST   | `/api/items/:itemId/variants`                                  | Create a variant               |
| GET    | `/api/items/:itemId/variants`                                  | List variants for an item      |
| GET    | `/api/items/:itemId/variants/:id`                              | Get variant by ID              |
| PUT    | `/api/items/:itemId/variants/:id`                              | Update a variant               |
| DELETE | `/api/items/:itemId/variants/:id`                              | Delete a variant               |
| PUT    | `/api/items/:itemId/variants/:id/properties`                   | Set/update variant properties  |
| DELETE | `/api/items/:itemId/variants/:id/properties/:key`              | Remove a specific property     |
| PUT    | `/api/items/:itemId/variants/bulk`                             | Bulk update multiple variants  |

## Acceptance Criteria

- [ ] Create `src/controllers/variant.controller.ts`
- [ ] Create `src/services/variant.service.ts`
- [ ] Create `src/routes/variant.routes.ts`
- [ ] Implement Zod validation schemas in `src/validators/variant.validator.ts`:
  - CreateVariant: variantName (required), sellingPrice (required, >= 0), costPrice (>= 0), quantity (>= 0), properties (optional object)
  - UpdateVariant: partial of CreateVariant
  - BulkUpdate: array of `{ variantId, updates }` objects
- [ ] **Property Management:**
  - `PUT .../properties` accepts `{ key: value }` pairs to add/update
  - `DELETE .../properties/:key` removes a single property
  - Audit each property change individually (key added, key modified, key removed)
- [ ] **Bulk Update:**
  - Accept an array of variant IDs with their respective updates
  - Apply updates atomically (all succeed or all fail) — use MongoDB transactions
  - Each variant's changes must be individually audit-logged
  - Return summary: `{ updated: number, failed: number, results: [] }`
- [ ] Validate `itemId` exists before operations
- [ ] On every CUD operation, call the audit logging service (Task 05)

## Technical Notes

- Bulk updates are the most complex part — test edge cases (invalid IDs, partial failures)
- Properties use Mongoose Map type: `variant.properties.set(key, value)` / `variant.properties.delete(key)`
- For bulk updates, compute the diff (old vs new) for each variant before applying changes
- Transaction support requires a MongoDB replica set (document this in README)

## Example: Bulk Update Request Body

```json
{
  "updates": [
    { "variantId": "abc123", "sellingPrice": 12.99, "properties": { "size": "XL" } },
    { "variantId": "def456", "sellingPrice": 9.99 },
    { "variantId": "ghi789", "quantity": 50 }
  ]
}
```

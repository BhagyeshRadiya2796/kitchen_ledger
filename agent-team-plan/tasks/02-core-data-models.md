# Task 02: Core Data Models (Store, Branch, Item, Variant)

**Assignee:** Architect Teammate
**Priority:** Critical (Blocker for CRUD tasks)
**Estimated Time:** 1.5 hours
**Dependencies:** Task 01

---

## Objective

Design and implement the Mongoose schemas and TypeScript interfaces for Store, Branch, Item, and Variant — the core domain entities of the Food Ordering POS system.

## Acceptance Criteria

- [ ] Create TypeScript interfaces in `src/types/`:
  - `IStore` — id, name, createdAt, updatedAt
  - `IBranch` — id, name, storeId (ref), address, createdAt, updatedAt
  - `IItem` — id, name, brand, category, productCode (barcode), branchId (ref), createdAt, updatedAt
  - `IVariant` — id, variantName, sellingPrice, costPrice, quantity, properties (Map of key-value pairs), itemId (ref), createdAt, updatedAt
  - `IVariantProperty` — key (string), value (string)

- [ ] Create Mongoose schemas in `src/models/`:
  - `Store.model.ts`
  - `Branch.model.ts`
  - `Item.model.ts`
  - `Variant.model.ts`

- [ ] Define indexes:
  - `Item`: compound index on `{ branchId: 1, productCode: 1 }` (unique per branch)
  - `Item`: index on `{ branchId: 1, category: 1 }`
  - `Variant`: index on `{ itemId: 1 }`
  - `Branch`: index on `{ storeId: 1 }`

- [ ] Enable `timestamps: true` on all schemas
- [ ] Add `toJSON` transform to remove `__v` and rename `_id` to `id`

## Technical Notes

- `properties` on Variant should use Mongoose `Map` type with `String` values for flexibility (e.g., `{ size: "L", spiceLevel: "Hot" }`)
- `productCode` is a barcode string — not necessarily numeric
- Item belongs to a Branch; Variant belongs to an Item (clear parent-child relationships)
- Consider adding a `deletedAt` soft-delete field for auditability (optional — discuss with team)

## Schema Relationships

```
Store (1) ──> (N) Branch (1) ──> (N) Item (1) ──> (N) Variant
```

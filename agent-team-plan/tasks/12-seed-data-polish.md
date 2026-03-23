# Task 12: Seed Data & Final Polish

**Assignee:** QA Teammate
**Priority:** Medium
**Estimated Time:** 1 hour
**Dependencies:** Task 03, Task 04, Task 05

---

## Objective

Create seed scripts with realistic food ordering data and perform final quality checks across the entire codebase.

## Acceptance Criteria

### Seed Data
- [ ] Create `src/scripts/seed.ts` with:
  - 1 Store: "FoodCourt Express"
  - 2 Branches: "Downtown" and "Mall Location"
  - 5+ Items per branch (realistic food items):
    - Chicken Burger (Variants: Regular, Large, XL — with size & spice properties)
    - Margherita Pizza (Variants: Small, Medium, Large — with crust type property)
    - Caesar Salad (Variants: Half, Full)
    - French Fries (Variants: Small, Medium, Large)
    - Iced Coffee (Variants: Regular, Large — with milk type property)
  - 3+ Variants per item with realistic prices and properties
  - 3 Mock users: Admin, Branch Manager, Staff member
- [ ] Create `npm run seed` script
- [ ] Create `npm run seed:clean` to reset the database

### Final Polish
- [ ] Verify all TypeScript compiles without errors (`npm run build`)
- [ ] Run linter and fix issues (`npm run lint`)
- [ ] Ensure all tests pass (`npm test`)
- [ ] Verify `.env.example` is complete
- [ ] Verify `.gitignore` includes: `node_modules`, `.env`, `dist`, `coverage`
- [ ] Remove any console.logs (use a proper logger or remove)
- [ ] Verify error responses are consistent across all endpoints
- [ ] Test the full flow manually: seed → CRUD → audit → feed

### Docker Verification
- [ ] `docker compose up --build` starts both containers from a clean state
- [ ] Backend waits for MongoDB health check before starting
- [ ] API responds at `http://localhost:3000/api/health`
- [ ] `docker compose down -v && docker compose up --build` works cleanly (fresh start)
- [ ] Dev mode with `docker-compose.dev.yml` supports hot-reload

### Bruno Collections Verification
- [ ] Open `bruno/` folder in Bruno app — all requests load correctly
- [ ] Select "local" environment
- [ ] Run Login → token is stored in environment variable
- [ ] Run Create Branch → branchId is stored
- [ ] Run Create Item → itemId is stored, auth token auto-injected
- [ ] Run Create Variant → variantId is stored
- [ ] Run Update Item → verify audit log endpoint shows the change
- [ ] Run Activity Feed → verify grouped response
- [ ] All requests use `{{baseUrl}}` and `{{authToken}}` — no hardcoded values

## Technical Notes

- Seed data should be idempotent (safe to run multiple times)
- Use `insertMany` for performance
- Seed script should connect to DB, insert data, and disconnect cleanly
- Seed script should work both locally and inside Docker: `docker compose exec backend npm run seed`

# Task 09: [BONUS] Branch-Level Isolation & Access Control

**Assignee:** CRUD Teammate
**Priority:** Medium (Bonus)
**Estimated Time:** 1.5 hours
**Dependencies:** Task 03, Task 04

---

## Objective

Implement branch-level data isolation so that users can only access and modify items/variants belonging to their assigned branch. Add role-based access control for different operations.

## Roles

| Role          | Permissions                                      |
|---------------|--------------------------------------------------|
| `ADMIN`       | Full access to all branches in a store           |
| `MANAGER`     | Full CRUD on their assigned branch               |
| `STAFF`       | Read all, Create and Update on their branch only |

## Acceptance Criteria

- [ ] Create `src/types/auth.types.ts`:
  ```typescript
  interface IUser {
    id: string;
    name: string;
    role: 'ADMIN' | 'MANAGER' | 'STAFF';
    storeId: string;
    branchId?: string; // null for ADMIN (access all branches)
  }
  ```
- [ ] Create `src/middlewares/auth.middleware.ts`:
  - `authenticate` — extract and validate user from request header (`X-User-Id`) using a mock user store
  - `authorize(...roles)` — check user has required role
  - `branchGuard` — verify user has access to the requested branch
- [ ] Create `src/data/mockUsers.ts` — seed data with 3-4 users across different roles/branches
- [ ] Apply `branchGuard` middleware to all item and variant routes
- [ ] ADMIN can query across branches; MANAGER/STAFF only see their branch data
- [ ] Audit logs must capture the user's role alongside userId
- [ ] Activity feed should respect branch isolation (non-admins only see their branch's feed)
- [ ] Return `403 Forbidden` for unauthorized branch access

## Technical Notes

- This is a mock auth system (no JWT/session management) — sufficient for demonstrating the pattern
- Branch isolation is enforced at the service layer, not just middleware, as a defense-in-depth measure
- ADMIN users pass `branchId` as a query parameter; MANAGER/STAFF have it inferred from their profile
- Consider creating a `withBranchScope(query, user)` utility that automatically adds branch filtering

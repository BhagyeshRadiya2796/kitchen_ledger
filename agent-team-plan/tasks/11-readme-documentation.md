# Task 11: README & Design Documentation

**Assignee:** QA Teammate
**Priority:** High
**Estimated Time:** 1.5 hours
**Dependencies:** All other tasks (write last)

---

## Objective

Write a comprehensive README documenting design decisions, setup instructions, API reference, and the required trade-off discussions.

## README Sections

### 1. Project Overview
- Brief description of the Food Ordering POS system
- Tech stack: TypeScript, Express, MongoDB (Dockerized), Mongoose, Bruno (API collections)

### 2. Getting Started (Single-Command Setup)
- Prerequisites: Docker & Docker Compose installed (no local Node.js/MongoDB needed)
- Single-command startup: `docker compose up --build`
- Dev mode with hot-reload: `docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build`
- Running tests: `docker compose exec backend npm test`
- Stopping: `docker compose down` (add `-v` to wipe MongoDB data)
- Fallback (without Docker): local Node.js 18+ and MongoDB 7+

### 2a. Bruno API Collections
- Install Bruno (https://www.usebruno.com)
- Open the `bruno/` folder in Bruno
- Select the "local" environment
- Run the **Login** request first to get a token (auto-stored in env)
- All subsequent requests auto-inject the Bearer token via pre-request scripts
- Variables like `{{itemId}}`, `{{branchId}}` are auto-set by post-response scripts

### 3. Architecture & Design Decisions
- Folder structure explanation
- Layer separation: Controller → Service → Model
- Why Zod for validation
- Write vs Read model separation (if applicable)

### 4. Data Model
- ER diagram (text-based or Mermaid)
- Schema descriptions
- Index strategy and rationale

### 5. API Reference
- All endpoints with request/response examples
- Pagination format
- Error response format

### 6. Audit Logging Design
- Schema design rationale
- How diffs are computed
- `requestId` for grouping multi-attribute changes
- Indexing strategy for audit queries

### 7. Activity Feed Design
- Grouping algorithm explanation
- 5-minute time window bucketing approach
- Summary generation logic
- Performance considerations (aggregation pipeline vs materialized view)

### 8. Trade-off Discussions (REQUIRED by assignment)
- [ ] **Synchronous vs Asynchronous Audit Logging:**
  - Sync: consistency guaranteed, simpler, adds latency to writes
  - Async: lower write latency, risk of log loss, eventual consistency
  - Our choice and why
- [ ] **Storage vs Readability of Logs:**
  - Normalized: smaller storage, harder to query
  - Denormalized: larger storage, faster reads, human-readable
  - Our approach: denormalized with entity names for readability
- [ ] **Scalability Considerations:**
  - Audit log growth rate and mitigation (TTL indexes, archival)
  - Activity feed aggregation performance at scale
  - Indexing strategy trade-offs (write speed vs read speed)
  - Potential sharding strategy (by branchId)

### 9. Docker Architecture
- Container topology diagram (MongoDB + Backend)
- Why Docker Compose for local development
- Scaling considerations: `docker compose up --scale backend=3` with a load balancer
- Volume mounts for development vs production
- Health checks and dependency ordering

### 10. Bruno API Collections
- How to use the Bruno collections
- Token flow: Login → token stored → injected into all requests
- Chained variables for request-to-request data flow
- How to add new requests

### 11. Bonus Features
- Rollback mechanism explanation
- Event-driven architecture design
- Branch-level isolation approach

### 12. Assumptions
- Document all assumptions made during development

## Acceptance Criteria

- [ ] README covers all sections above
- [ ] Trade-off discussions are thoughtful and demonstrate understanding (not just pros/cons lists)
- [ ] Includes working setup instructions (someone should be able to clone and run)
- [ ] API examples use realistic data (Chicken Burger, Pizza, etc.)
- [ ] Mermaid diagram for data model relationships

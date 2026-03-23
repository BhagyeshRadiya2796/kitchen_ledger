# Food Ordering POS Backend

A backend system for managing food ordering point-of-sale operations, featuring full CRUD for items and variants, attribute-level audit logging with diff tracking, grouped activity feeds, and a transactional rollback mechanism.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 18+ with TypeScript (strict mode) |
| Framework | Express 5 |
| Database | MongoDB 7 (replica set for transactions) |
| Validation | Zod (runtime type checking + TS inference) |
| Auth | JWT with role-based access control |
| Testing | Jest + Supertest + mongodb-memory-server |
| API Collections | Bruno + Postman (both included) |
| Containerization | Docker + Docker Compose |

---

## Requirements Checklist

### Core Requirements
- [x] Item CRUD (Create, Read, Update, Delete) with cascade delete
- [x] Variant CRUD under Items
- [x] Variant properties (add, remove, modify key-value pairs)
- [x] Bulk update across multiple variants (transactional, all-or-nothing)
- [x] Audit logging with attribute-level diff (who, what, when, old value -> new value)
- [x] Request grouping (multiple changes in one request share `requestId`)
- [x] Activity feed with grouping (same user + same item + 5-minute window)
- [x] Human-readable summaries (e.g., "Alice updated selling price of Chicken Burger (Variants: L, XL)")

### Technical Expectations
- [x] TypeScript + MongoDB
- [x] Well-structured audit log schemas (6 strategic indexes)
- [x] Efficient querying with pagination (all list endpoints)
- [x] Indexing strategy and performance considerations (10 indexes documented)
- [x] Layered architecture: Controller -> Service -> Model

### Trade-off Discussions (in this README)
- [x] Synchronous vs asynchronous audit logging
- [x] Storage vs readability of logs
- [x] Scalability considerations as data grows

### Bonus Features (All 3 Implemented)
- [x] **Rollback using audit logs** -- single entry, request-level, and point-in-time rollback
- [x] **Event-driven architecture** -- in-process EventBus with sync/async modes + dead-letter queue
- [x] **Branch-level isolation and access control** -- ADMIN / MANAGER / STAFF roles with branch scoping

---

## Quick Start

### Prerequisites

- **Docker Desktop** installed ([download](https://www.docker.com/products/docker-desktop)) -- no local Node.js or MongoDB needed

### One-Command Setup

```bash
# macOS / Linux
./run.sh

# Windows
run.bat
```

This single command will:
1. Start MongoDB (with replica set) + Backend via Docker
2. Wait for health checks to pass
3. Seed the database with sample data (11 items, 27 variants across 2 branches)
4. Print available test users and API URLs

> The API will be available at **http://localhost:3000/api**

### Manual Setup (Alternative)

```bash
# Start containers
docker compose up --build

# In another terminal -- seed the database
docker compose exec backend npm run seed

# Run tests
docker compose exec backend npm test
```

### Development Mode (Hot Reload)

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

Source files are mounted into the container, and `ts-node-dev` restarts the server on every change.

### Local Development (without Docker)

Requires Node.js 18+ and MongoDB 7+ (running as a replica set).

```bash
npm install
cp .env.example .env       # Edit MONGODB_URI if needed
npm run dev                 # Start with hot-reload
```

### Stopping

```bash
docker compose down        # Stop containers (data persists)
docker compose down -v     # Stop and wipe MongoDB data
```

### Environment Variables

The `.env.example` file is pre-configured for Docker -- just copy it:

```bash
cp .env.example .env
```

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Server port |
| `MONGODB_URI` | `mongodb://mongodb:27017/food-ordering-pos?replicaSet=rs0` | MongoDB connection string |
| `NODE_ENV` | `development` | Environment mode |
| `JWT_SECRET` | `dev-secret-key` | JWT signing secret |
| `AUDIT_MODE` | `sync` | Audit logging mode (`sync` or `async`) |

> When running via Docker Compose, environment variables are injected directly from `docker-compose.yml` -- the `.env` file is only needed for local development without Docker.

---

## API Collections

### Bruno (Git-Friendly, Offline)

The `bruno/` directory contains a complete set of API request definitions for [Bruno](https://www.usebruno.com).

**Setup:**
1. Install Bruno from [usebruno.com](https://www.usebruno.com)
2. Open Bruno -> **Open Collection** -> navigate to the `bruno/` folder
3. Select the **local** environment from the environment dropdown

**Workflow:**
1. Run the **Login** request first -- stores JWT token in `{{authToken}}`
2. All subsequent requests auto-inject the Bearer token via a collection-level pre-request script
3. Chained variables are auto-set by post-response scripts:
   - Create Item stores `{{itemId}}`
   - Create Variant stores `{{variantId}}`
   - Create Branch stores `{{branchId}}`
4. Use these variables in subsequent requests

### Postman (Import Ready)

The `postman-collection/` directory contains importable Postman files.

**Setup:**
1. Open Postman -> **Import** -> drag and drop both files:
   - `postman-collection/Food Ordering POS.json` (collection -- 28 requests)
   - `postman-collection/local.json` (environment variables)
2. Select **local** environment from the environment dropdown (top-right)
3. Run the **Login** request first to get a JWT token
4. Copy the token from the response and set it as `authToken` in the environment

**Environment Variables:**

| Variable | Description |
|----------|-------------|
| `baseUrl` | `http://localhost:3000/api` |
| `authToken` | JWT token (set after Login) |
| `userId` | Current user ID |
| `storeId` | Store ID (set after seeding or creating) |
| `branchId` | Branch ID (set after seeding or creating) |
| `itemId` | Item ID (set after Create Item) |
| `variantId` | Variant ID (set after Create Variant) |
| `requestId` | Request ID (for audit log queries) |
| `logId` | Audit log ID (for rollback operations) |

### cURL (Quick Test)

```bash
# Login
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"userId":"admin1"}' | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['token'])")

# List stores (to get storeId and branchId)
curl -s http://localhost:3000/api/stores -H "Authorization: Bearer $TOKEN" | python3 -m json.tool

# List branches
curl -s http://localhost:3000/api/branches -H "Authorization: Bearer $TOKEN" | python3 -m json.tool

# List items (replace BRANCH_ID with actual ID from branches response)
curl -s "http://localhost:3000/api/branches/BRANCH_ID/items" -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
```

---

## Quick Testing Walkthrough

Follow these steps to exercise every major feature after running `./run.sh`:

### 1. Authenticate
```
POST /api/auth/login
Body: { "userId": "admin1" }
```
Copy the `token` from the response -- use as `Bearer <token>` in all subsequent requests.

### 2. Browse Seeded Data
```
GET /api/stores                              # Get store + IDs
GET /api/branches                            # Get branch IDs
GET /api/branches/:branchId/items            # List items (11 total)
GET /api/items/:itemId/variants              # List variants for an item
```

### 3. Create & Update (triggers audit logging)
```
POST /api/branches/:branchId/items           # Create a new item
PUT  /api/branches/:branchId/items/:id       # Update it (changes are tracked)
POST /api/items/:itemId/variants             # Add a variant
PUT  /api/items/:itemId/variants/bulk        # Bulk update variants (transactional)
```

### 4. Check Audit Trail
```
GET /api/audit-logs                          # See all audit entries
GET /api/audit-logs?entityType=ITEM          # Filter by entity type
GET /api/audit-logs/request/:requestId       # All changes from one request
```

### 5. View Activity Feed
```
GET /api/activity-feed?branchId=:branchId    # Grouped activity feed
GET /api/activity-feed/item/:itemId          # Feed for specific item
GET /api/activity-feed/user/:userId          # Feed for specific user
```

### 6. Test Rollback (Bonus)
```
POST /api/audit-logs/:logId/rollback         # Rollback single change
POST /api/audit-logs/request/:reqId/rollback # Rollback entire request
POST /api/rollback/entity                    # Point-in-time rollback
```

### 7. Run Tests
```bash
docker compose exec backend npm test
```

---

## API Reference

### Complete Endpoint Table

| Method | Path | Description | Auth | Roles |
|--------|------|-------------|------|-------|
| `POST` | `/api/auth/login` | Login (get JWT token) | No | -- |
| `GET` | `/api/health` | Health check | No | -- |
| **Stores** | | | | |
| `POST` | `/api/stores` | Create store | Yes | Any |
| `GET` | `/api/stores` | List stores | Yes | Any |
| `GET` | `/api/stores/:id` | Get store | Yes | Any |
| **Branches** | | | | |
| `POST` | `/api/branches` | Create branch | Yes | Any |
| `GET` | `/api/branches` | List branches | Yes | Any |
| `GET` | `/api/branches/:id` | Get branch | Yes | Any |
| **Items** | | | | |
| `POST` | `/api/branches/:branchId/items` | Create item | Yes | ADMIN, MANAGER, STAFF |
| `GET` | `/api/branches/:branchId/items` | List items (paginated, filterable) | Yes | Any |
| `GET` | `/api/branches/:branchId/items/:id` | Get item by ID | Yes | Any |
| `PUT` | `/api/branches/:branchId/items/:id` | Update item | Yes | ADMIN, MANAGER, STAFF |
| `DELETE` | `/api/branches/:branchId/items/:id` | Delete item (cascades to variants) | Yes | ADMIN, MANAGER |
| **Variants** | | | | |
| `POST` | `/api/items/:itemId/variants` | Create variant | Yes | ADMIN, MANAGER, STAFF |
| `GET` | `/api/items/:itemId/variants` | List variants | Yes | Any |
| `GET` | `/api/items/:itemId/variants/:id` | Get variant by ID | Yes | Any |
| `PUT` | `/api/items/:itemId/variants/:id` | Update variant | Yes | ADMIN, MANAGER, STAFF |
| `DELETE` | `/api/items/:itemId/variants/:id` | Delete variant | Yes | ADMIN, MANAGER |
| `PUT` | `/api/items/:itemId/variants/bulk` | Bulk update (transactional) | Yes | ADMIN, MANAGER, STAFF |
| **Variant Properties** | | | | |
| `PUT` | `/api/items/:itemId/variants/:id/properties` | Add/update properties | Yes | ADMIN, MANAGER, STAFF |
| `DELETE` | `/api/items/:itemId/variants/:id/properties/:key` | Remove a property | Yes | ADMIN, MANAGER |
| **Audit Logs** | | | | |
| `GET` | `/api/audit-logs` | Query audit logs (filterable) | Yes | Any |
| `GET` | `/api/audit-logs/request/:requestId` | Get logs by request ID | Yes | Any |
| **Activity Feed** | | | | |
| `GET` | `/api/activity-feed` | Grouped activity feed | Yes | Any |
| `GET` | `/api/activity-feed/item/:itemId` | Feed by item | Yes | Any |
| `GET` | `/api/activity-feed/user/:userId` | Feed by user | Yes | Any |
| **Rollback** | | | | |
| `POST` | `/api/audit-logs/:logId/rollback` | Rollback single entry | Yes | ADMIN, MANAGER |
| `POST` | `/api/audit-logs/request/:requestId/rollback` | Rollback entire request | Yes | ADMIN, MANAGER |
| `POST` | `/api/rollback/entity` | Point-in-time rollback | Yes | ADMIN, MANAGER |

### Authentication

All endpoints (except health check and login) require a Bearer token.

```
POST /api/auth/login
Body: { "userId": "admin1" }
Response: { "success": true, "data": { "token": "jwt...", "user": {...} } }
```

**Available mock users:**

| User ID | Name | Role | Branch Access |
|---------|------|------|---------------|
| `admin1` | Charlie Admin | ADMIN | All branches |
| `manager1` | Alice Manager | MANAGER | Downtown |
| `manager2` | Diana Manager | MANAGER | Mall Location |
| `staff1` | Bob Staff | STAFF | Downtown |

### Request & Response Examples

**Create Item:**
```json
POST /api/branches/:branchId/items
{
  "name": "Chicken Burger",
  "brand": "BurgerKing",
  "category": "Burgers",
  "productCode": "BRG-001"
}

Response (201):
{
  "success": true,
  "data": {
    "id": "...",
    "name": "Chicken Burger",
    "brand": "BurgerKing",
    "category": "Burgers",
    "productCode": "BRG-001",
    "branchId": "...",
    "createdAt": "...",
    "updatedAt": "..."
  },
  "message": "Item created successfully",
  "requestId": "uuid"
}
```

**Create Variant:**
```json
POST /api/items/:itemId/variants
{
  "variantName": "Large",
  "sellingPrice": 12.99,
  "costPrice": 6.50,
  "quantity": 100,
  "properties": {
    "size": "Large",
    "spiceLevel": "Medium"
  }
}
```

**Bulk Update Variants:**
```json
PUT /api/items/:itemId/variants/bulk
{
  "updates": [
    { "variantId": "id1", "sellingPrice": 14.99 },
    { "variantId": "id2", "sellingPrice": 14.99, "quantity": 50 }
  ]
}
```

**Point-in-Time Rollback:**
```json
POST /api/rollback/entity
{
  "entityType": "ITEM",
  "entityId": "...",
  "targetTimestamp": "2025-01-01T00:00:00Z"
}
```

### Query Parameters

**List Items:** `?page=1&limit=20&category=Burgers&brand=BurgerKing`

**Audit Logs:** `?entityType=ITEM&entityId=...&userId=...&branchId=...&from=2025-01-01&to=2025-12-31&page=1&limit=20`

**Activity Feed:** `?branchId=...&from=2025-01-01&to=2025-12-31&page=1&limit=20`

### Error Response Format

```json
{
  "success": false,
  "error": "Descriptive error message",
  "requestId": "uuid"
}
```

| Status | Meaning |
|--------|---------|
| 400 | Bad request / Invalid input |
| 401 | Unauthorized (missing or invalid token) |
| 403 | Forbidden (insufficient role or branch access) |
| 404 | Resource not found |
| 409 | Conflict (e.g., duplicate productCode) |
| 422 | Validation error (Zod) |
| 500 | Internal server error |

### Pagination Format

All paginated endpoints return:

```json
{
  "success": true,
  "data": {
    "data": [...],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 42,
      "totalPages": 3
    }
  },
  "requestId": "uuid"
}
```

---

## Architecture

### Folder Structure

```
src/
├── app.ts                    # Express app setup (middlewares, routes)
├── server.ts                 # Entry point (DB connect, start server)
├── config/
│   ├── database.ts           # Mongoose connection with retry logic
│   └── env.ts                # Environment variable configuration
├── controllers/              # HTTP layer (parse request, call service, send response)
│   ├── item.controller.ts
│   ├── variant.controller.ts
│   ├── audit.controller.ts
│   ├── activityFeed.controller.ts
│   └── rollback.controller.ts
├── events/                   # Event-driven audit system
│   ├── eventBus.ts           # Typed in-process event emitter
│   ├── audit.events.ts       # Event type definitions
│   ├── handlers/
│   │   └── auditLog.handler.ts  # Persists events to MongoDB
│   └── index.ts
├── middlewares/
│   ├── auth.ts               # JWT auth + mock users
│   ├── authorize.ts          # Role-based access control
│   ├── errorHandler.ts       # Global error handler
│   └── requestId.ts          # UUID request ID injection
├── models/                   # Mongoose schemas
│   ├── Store.model.ts
│   ├── Branch.model.ts
│   ├── Item.model.ts
│   ├── Variant.model.ts
│   ├── AuditLog.model.ts
│   └── DeadLetterQueue.model.ts
├── routes/                   # Express route definitions
├── services/                 # Business logic layer
│   ├── item.service.ts
│   ├── variant.service.ts
│   ├── audit.service.ts
│   ├── activityFeed.service.ts
│   ├── rollback.service.ts
│   └── auditEventEmitter.ts
├── utils/
│   ├── diff.ts               # Attribute-level diff computation
│   ├── summaryGenerator.ts   # Human-readable activity summaries
│   ├── branchScope.ts        # Branch isolation utilities
│   └── response.ts           # Standardized API response helpers
└── validators/               # Zod request body schemas
    ├── item.validator.ts
    └── variant.validator.ts
```

### Layered Architecture

```
HTTP Request
    │
    ▼
Controller  ──  Validates input (Zod), extracts params
    │
    ▼
Service     ──  Business logic, DB queries, diff computation
    │
    ▼
Model       ──  Mongoose schema, indexes, toJSON transforms
    │
    ▼
MongoDB
```

Controllers never access MongoDB directly. Services return structured `ServiceResult<T>` objects with success/error states and HTTP status codes. This separation makes the code testable (services can be unit tested without HTTP) and maintainable.

### Why Zod

Zod provides runtime type validation with TypeScript type inference. Unlike Mongoose validation alone (which gives database-level errors), Zod validates at the controller level and produces user-friendly error messages before any database interaction. This means:

- Validation errors return 422 with clear messages
- Invalid data never reaches the database layer
- TypeScript types are inferred from schemas (no duplication)

---

## Data Model

### ER Diagram

```mermaid
erDiagram
    STORE ||--o{ BRANCH : has
    BRANCH ||--o{ ITEM : contains
    ITEM ||--o{ VARIANT : has
    VARIANT ||--o{ AUDIT_LOG : tracked_by
    ITEM ||--o{ AUDIT_LOG : tracked_by

    STORE {
        ObjectId _id
        string name
        Date createdAt
        Date updatedAt
    }

    BRANCH {
        ObjectId _id
        string name
        ObjectId storeId FK
        string address
        Date createdAt
        Date updatedAt
    }

    ITEM {
        ObjectId _id
        string name
        string brand
        string category
        string productCode
        ObjectId branchId FK
        Date createdAt
        Date updatedAt
    }

    VARIANT {
        ObjectId _id
        string variantName
        number sellingPrice
        number costPrice
        number quantity
        Map properties
        ObjectId itemId FK
        Date createdAt
        Date updatedAt
    }

    AUDIT_LOG {
        ObjectId _id
        string userId
        string userName
        string action
        string entityType
        string entityId
        string entityName
        string parentEntityId
        string parentEntityName
        string branchId
        array changes
        string requestId
        Date timestamp
    }
```

### Index Strategy

| Collection | Index | Purpose |
|-----------|-------|---------|
| Item | `{ branchId: 1, productCode: 1 }` (unique) | Enforce unique product codes per branch, fast lookups |
| Item | `{ branchId: 1, category: 1 }` | Filter items by category within a branch |
| Variant | `{ itemId: 1 }` | List variants for an item |
| AuditLog | `{ entityType: 1, entityId: 1, timestamp: -1 }` | Query audit trail for a specific entity |
| AuditLog | `{ userId: 1, timestamp: -1 }` | Query changes by user |
| AuditLog | `{ branchId: 1, timestamp: -1 }` | Query changes by branch |
| AuditLog | `{ requestId: 1 }` | Group changes by request |
| AuditLog | `{ parentEntityId: 1, timestamp: -1 }` | Find variant changes by parent item |
| AuditLog | `{ timestamp: -1 }` | General time-ordered queries |
| Branch | `{ storeId: 1 }` | List branches for a store |

---

## Audit Logging Design

### Schema

Each audit log entry captures:

- **Who**: `userId`, `userName`
- **What**: `action` (CREATE/UPDATE/DELETE), `entityType` (ITEM/VARIANT/VARIANT_PROPERTY), `entityId`, `entityName`
- **Where**: `branchId`
- **When**: `timestamp`
- **How**: `changes[]` array of `{ attribute, oldValue, newValue }`
- **Context**: `requestId` (groups all changes from one API call), `parentEntityId` (links variant changes to their parent item)

### Diff Computation

The `computeDiff()` utility compares old and new document states field-by-field:

1. Converts both values to strings for consistent comparison
2. Only records attributes that actually changed (no noise)
3. Handles Mongoose Maps, nested objects, and null/undefined
4. For CREATE: all initial values logged (`oldValue: null`)
5. For DELETE: all final values logged (`newValue: null`)
6. For UPDATE: only changed attributes logged

### RequestId Grouping

Every HTTP request gets a UUID (`x-request-id` header or auto-generated). All audit log entries created during that request share the same `requestId`. This enables:

- Viewing all changes from a single operation
- Rolling back an entire request's changes atomically
- Tracing changes through the system

---

## Activity Feed Design

### Grouping Algorithm

The activity feed uses a MongoDB aggregation pipeline to group audit log entries by:

1. **User** (`userId`) -- each user's actions are separate
2. **Item** (`parentEntityId` or `entityId`) -- changes to different items are separate
3. **Time bucket** (5-minute window) -- changes within the same 5 minutes are grouped

The 5-minute bucketing works by:
```
timeBucket = timestamp - (timestamp % 300000ms)
```

This floors each timestamp to its nearest 5-minute boundary, creating consistent windows like 12:00-12:04:59, 12:05-12:09:59, etc.

### Summary Generation

Each group gets a human-readable summary generated from the actions:

- `"Alice updated selling price of Chicken Burger (Variants: L, XL)"`
- `"Bob created Chicken Burger with 3 variants"`
- `"Charlie deleted variant XL from Margherita Pizza"`

The summary generator:
1. Categorizes actions into creates, updates, and deletes
2. Collects all changed attributes and humanizes names (e.g., `sellingPrice` becomes `selling price`)
3. Lists affected variant names when multiple variants are involved
4. Joins compound summaries with semicolons

### Performance Considerations

The aggregation pipeline runs on MongoDB's server-side engine, which is much faster than client-side grouping. The `branchId + timestamp` compound index supports the initial `$match` stage efficiently. For very large datasets, consider:

- Adding a TTL index to automatically expire old audit logs
- Pre-computing activity feed groups as a materialized view
- Sharding the audit log collection by `branchId`

---

## Trade-off Discussions

### Synchronous vs Asynchronous Audit Logging

**Our approach: Synchronous by default (`AUDIT_MODE=sync`), with async option available.**

In sync mode, audit log writes happen in the same request-response cycle as the data mutation. The audit entry is written to MongoDB before the response is sent to the client.

**Advantages of sync:**
- **Strong consistency**: If the API returns 200, the audit log is guaranteed to exist. There is no window where a change exists without its audit trail.
- **Simpler debugging**: Audit logs are immediately queryable after a mutation, which simplifies development and testing.
- **No message queue infrastructure**: No need for Redis, RabbitMQ, or Kafka.

**The cost we pay:**
- Each write operation takes ~2-5ms longer because of the audit log insert. For a POS system with moderate traffic (hundreds of requests/minute), this latency is acceptable.
- If the audit log write fails, the entire operation could appear to fail (though we handle this gracefully).

**When to switch to async:**
The system includes an `AUDIT_MODE=async` option backed by an in-process event bus. When enabled, the audit service emits events instead of writing directly, and a background handler persists them. Failed events go to a dead-letter queue. This mode trades consistency for lower latency and is appropriate for high-throughput scenarios (thousands of requests/second).

### Storage vs Readability of Audit Logs

**Our approach: Denormalized with human-readable names.**

Each audit log entry stores `entityName`, `userName`, `parentEntityName`, and string representations of old/new values. This means:

**Advantages:**
- Audit logs are self-contained and human-readable. You can read an entry without joining to other collections.
- Historical accuracy is preserved. If an item is renamed from "Chicken Burger" to "Spicy Chicken Burger", the old audit logs still say "Chicken Burger" because that was the name at the time.
- Querying is fast: no joins needed for display.

**The cost we pay:**
- More storage per entry (~200-500 bytes of duplicated name data per entry).
- If we wanted to retroactively correct entity names in audit logs (which we generally do not), we would need a migration.

**Why this trade-off is correct for audit logs:**
Audit logs are an append-only, immutable record of what happened. They should capture the state *at the time of the change*, not reference mutable data. Normalization would save storage but break the historical accuracy guarantee.

### Scalability Considerations

**Audit log growth rate:**
Each data mutation generates 1 audit log entry (~1KB). A busy POS system might generate 10,000 entries/day per branch. With 100 branches, that is 1M entries/month, or ~1GB/month of audit data.

**Mitigation strategies:**
1. **TTL indexes**: MongoDB supports automatic document expiration. Adding `AuditLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7776000 })` would auto-delete entries older than 90 days.
2. **Archival**: Move old audit logs to cold storage (S3/GCS) before TTL expires, preserving the full history while keeping MongoDB lean.
3. **Capped collections**: For the activity feed use case, a capped collection limits size automatically, though this sacrifices queryability.

**Activity feed aggregation at scale:**
The aggregation pipeline groups by userId + itemId + timeBucket. With proper indexes (`branchId + timestamp`), the `$match` stage narrows the dataset before grouping. For very large datasets:
- Limit the default time range (e.g., last 7 days)
- Pre-compute and cache popular feed queries
- Consider a dedicated read model updated by change events

**Index trade-offs:**
We maintain 6 indexes on the AuditLog collection. Each index adds ~10-20% write overhead but makes specific query patterns fast. The indexes were chosen based on actual query patterns (by entity, by user, by branch, by request, by time). In a write-heavy scenario, we could remove less-used indexes (e.g., `parentEntityId`) and accept slower queries for those patterns.

**Sharding strategy:**
If a single MongoDB instance becomes a bottleneck, the AuditLog collection can be sharded by `branchId`. This works well because:
- Most queries filter by branch (locality of reference)
- Different branches have independent audit trails
- Bulk operations happen within a single branch

---

## Docker Architecture

### Container Topology

```
┌──────────────────────────────────────────────┐
│                Docker Compose                │
│                                              │
│  ┌──────────────┐    ┌───────────────────┐  │
│  │   MongoDB 7   │    │   Backend (Node)  │  │
│  │               │◄───│                   │  │
│  │  Replica Set  │    │   Express + TS    │  │
│  │  (rs0, 1 node)│    │   Port 3000      │  │
│  │  Port 27017   │    │                   │  │
│  └──────────────┘    └───────────────────┘  │
│         │                     │              │
│    mongo-data              (volumes)         │
│    (persistent)            (dev mode)        │
└──────────────────────────────────────────────┘
```

### Why Docker Compose

- **Zero-config setup**: `docker compose up --build` gives developers a working environment without installing Node.js, MongoDB, or configuring replica sets
- **Replica set requirement**: MongoDB transactions (used for bulk updates and rollbacks) require a replica set, which is non-trivial to configure locally. Docker Compose handles this automatically via the health check script.
- **Production parity**: The same Docker image runs locally and in production

### Health Checks and Dependency Ordering

The MongoDB container has a health check that:
1. Attempts `rs.status()` to check if the replica set is initialized
2. If not, runs `rs.initiate()` to set it up
3. The backend container uses `depends_on: { mongodb: { condition: service_healthy } }` to wait

This ensures the backend never starts before MongoDB is fully ready with a replica set.

### Development vs Production

| Aspect | Production | Development |
|--------|-----------|-------------|
| Build | Multi-stage (compiled JS) | Single-stage (TypeScript) |
| Server | `node dist/server.js` | `ts-node-dev --respawn` |
| Source | Copied into image | Volume-mounted |
| Dependencies | Production only | All (including dev) |

---

## Bonus Features

### Rollback Mechanism

The system supports three rollback strategies:

1. **Single entry rollback** (`POST /api/audit-logs/:logId/rollback`): Reverses a single audit log entry
2. **Request rollback** (`POST /api/audit-logs/request/:requestId/rollback`): Reverses all changes from a single request, in reverse chronological order
3. **Point-in-time rollback** (`POST /api/rollback/entity`): Reverts an entity to its state at a specific timestamp

Each rollback:
- Checks for conflicts (current state vs expected state)
- Supports a `?force=true` flag to skip conflict checks
- Creates its own audit log entries (with `metadata.rollbackOf` reference)
- Uses MongoDB transactions for atomicity

### Event-Driven Architecture

The audit system supports both sync and async modes:
- **Sync mode**: Audit service writes directly to MongoDB (default)
- **Async mode**: Audit events are emitted to an in-process EventBus, and a handler persists them asynchronously
- **Dead-letter queue**: Failed async events are saved to `audit_log_failures` collection for retry
- **Fault isolation**: Event handler errors never crash the application

### Branch-Level Isolation

Items are scoped to branches via `branchId`. The unique constraint on `{ branchId, productCode }` ensures product codes are unique within a branch but can be reused across branches. Audit logs include `branchId` for branch-scoped querying.

**Role-based access control:**

| Role | Read | Create/Update | Delete |
|------|------|---------------|--------|
| ADMIN | All branches | All branches | All branches |
| MANAGER | All branches | Own branch only | Own branch only |
| STAFF | All branches | Own branch only | No |

---

## Testing

```bash
# Run all tests (inside Docker)
docker compose exec backend npm test

# Run locally (requires Node.js 18+)
npm test
```

Tests use `mongodb-memory-server` (in-memory MongoDB) so no external database is needed.

**Test coverage includes:**
- Unit tests: diff computation, summary generation, activity grouping
- Integration tests: item CRUD, variant CRUD, bulk updates, audit logs, activity feed

---

## Seed Data

The seed script creates realistic data for testing:

| Entity | Count | Details |
|--------|-------|---------|
| Store | 1 | FoodCourt Express |
| Branches | 2 | Downtown, Mall Location |
| Items | 11 | Burgers, Pizzas, Salads, Sides, Beverages, Desserts |
| Variants | 27 | 2-3 per item with properties (size, spice level, etc.) |

```bash
# Seed (or re-seed) the database
docker compose exec backend npm run seed
```

---

## Assumptions

1. **Authentication is mock-based**: The system uses hardcoded mock users (`admin1`, `manager1`, `manager2`, `staff1`) with JWT tokens. A production system would integrate with an identity provider.

2. **Single-node replica set**: MongoDB runs as a single-node replica set for transaction support. In production, this would be a multi-node replica set or MongoDB Atlas.

3. **In-process event bus**: The async audit mode uses Node.js EventEmitter. A production system would use a durable message broker (Redis Pub/Sub, RabbitMQ, Kafka) for guaranteed delivery.

4. **No file uploads or images**: Items and variants are text-only. A real POS would include product images.

5. **Prices are in a single currency**: No multi-currency support. All prices are assumed to be in the same unit.

6. **No real-time updates**: The activity feed is pull-based (polling). A production system might add WebSocket support for real-time feed updates.

7. **Audit logs are immutable**: Once created, audit log entries are never modified or deleted (except via the rollback mechanism which creates new entries). This is by design for auditability.

8. **Variant properties are string-only**: The properties map stores `Map<string, string>`. More complex property types (numbers, booleans, nested objects) would need schema changes.

9. **No rate limiting**: The API does not implement rate limiting. A production deployment would add this at the API gateway or middleware level.

10. **Store and branch management is basic**: Store/branch CRUD is available but minimal since the focus is on item/variant management and audit logging.

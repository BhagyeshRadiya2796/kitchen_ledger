# Task 13: Bruno API Collections with Auth Scripts

**Assignee:** QA Teammate
**Priority:** High
**Estimated Time:** 1.5 hours
**Dependencies:** Task 03, Task 04, Task 05, Task 06, Task 07, Task 09

---

## Objective

Create comprehensive Bruno API collections for every endpoint in the project, with pre-request scripts that handle authentication token passing automatically. Bruno is a Git-friendly, offline API client — all collections are stored as plain files in the repo.

## What is Bruno?

Bruno stores API requests as `.bru` files (plain text, Git-versionable). Collections live inside the project repo so any developer cloning the repo gets the API collection for free — no importing Postman files or sharing links.

## Folder Structure

```
bruno/
├── bruno.json                  # Bruno collection config
├── environments/
│   ├── local.bru               # Local Docker environment
│   └── production.bru          # Production environment (template)
├── scripts/
│   └── auth.js                 # Shared pre-request script for token injection
├── Auth/
│   └── Login.bru               # POST /api/auth/login
├── Stores/
│   ├── Create Store.bru
│   ├── List Stores.bru
│   └── Get Store.bru
├── Branches/
│   ├── Create Branch.bru
│   ├── List Branches.bru
│   └── Get Branch.bru
├── Items/
│   ├── Create Item.bru
│   ├── List Items.bru
│   ├── Get Item.bru
│   ├── Update Item.bru
│   └── Delete Item.bru
├── Variants/
│   ├── Create Variant.bru
│   ├── List Variants.bru
│   ├── Get Variant.bru
│   ├── Update Variant.bru
│   ├── Delete Variant.bru
│   ├── Update Properties.bru
│   └── Bulk Update Variants.bru
├── Audit Logs/
│   ├── Get Audit Logs.bru
│   ├── Get Logs by Entity.bru
│   └── Get Logs by Request ID.bru
├── Activity Feed/
│   ├── Get Activity Feed.bru
│   └── Get Feed by Branch.bru
└── Rollback/
    ├── Rollback Single Entry.bru
    ├── Rollback by Request.bru
    └── Rollback Point in Time.bru
```

## Acceptance Criteria

### Collection Setup
- [ ] Create `bruno.json` at `bruno/bruno.json`:
  ```json
  {
    "version": "1",
    "name": "Food Ordering POS",
    "type": "collection",
    "ignore": ["node_modules", "dist"]
  }
  ```

### Environment Files
- [ ] Create `bruno/environments/local.bru`:
  ```
  vars {
    baseUrl: http://localhost:3000/api
    authToken:
    userId:
  }
  ```
- [ ] Create `bruno/environments/production.bru` as a template with placeholder values

### Authentication Script (Token Passing)
- [ ] Create `Login.bru` request that POSTs to `/api/auth/login` with mock credentials
- [ ] In the Login request's **post-response script**, extract the JWT token and store it in the environment:
  ```javascript
  // Post-response script in Login.bru
  if (res.status === 200) {
    bru.setEnvVar("authToken", res.body.token);
    bru.setEnvVar("userId", res.body.user.id);
  }
  ```
- [ ] All other requests must include a **pre-request script** that reads the token from the environment and sets the Authorization header:
  ```javascript
  // Pre-request script (in each .bru file or collection-level)
  const token = bru.getEnvVar("authToken");
  if (token) {
    req.setHeader("Authorization", `Bearer ${token}`);
  }
  ```
- [ ] Alternatively, use Bruno's **collection-level pre-request script** so the token is injected once for all requests (preferred approach — DRY)

### Request Definitions
Each `.bru` file must include:
- [ ] Correct HTTP method and URL using `{{baseUrl}}` variable
- [ ] Request body with realistic sample data (food ordering domain)
- [ ] Required headers (`Content-Type: application/json`)
- [ ] Auth header via script (not hardcoded)
- [ ] Descriptive docs section explaining the endpoint

### Sample Request Bodies

**Create Item:**
```json
{
  "name": "Chicken Burger",
  "brand": "BurgerKing",
  "category": "Burgers",
  "productCode": "BRG-001"
}
```

**Create Variant:**
```json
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
{
  "variantIds": ["{{variantId1}}", "{{variantId2}}", "{{variantId3}}"],
  "updates": {
    "sellingPrice": 14.99
  }
}
```

### Chained Variables (Request-to-Request)
- [ ] Create Item → store `itemId` from response:
  ```javascript
  // Post-response script
  if (res.status === 201) {
    bru.setEnvVar("itemId", res.body.data._id);
  }
  ```
- [ ] Create Variant → store `variantId` from response
- [ ] Create Branch → store `branchId` from response
- [ ] Subsequent requests use `{{itemId}}`, `{{variantId}}`, `{{branchId}}` in URLs

### Pagination & Query Params
- [ ] List endpoints must include query params: `?page=1&limit=20`
- [ ] Activity feed must include: `?page=1&limit=10&branchId={{branchId}}`
- [ ] Audit logs must include: `?entityType=ITEM&entityId={{itemId}}`

## Example `.bru` File

```
meta {
  name: Create Item
  type: http
  seq: 1
}

post {
  url: {{baseUrl}}/branches/{{branchId}}/items
  body: json
  auth: none
}

headers {
  Content-Type: application/json
}

body:json {
  {
    "name": "Chicken Burger",
    "brand": "BurgerKing",
    "category": "Burgers",
    "productCode": "BRG-001"
  }
}

script:pre-request {
  const token = bru.getEnvVar("authToken");
  if (token) {
    req.setHeader("Authorization", `Bearer ${token}`);
  }
}

script:post-response {
  if (res.status === 201) {
    bru.setEnvVar("itemId", res.body.data._id);
  }
}

docs {
  Create a new item under a specific branch.
  Requires authentication.
  The productCode must be unique within the branch.
}
```

## Technical Notes

- Bruno files are plain text and Git-friendly — commit them alongside the source code
- Use collection-level pre-request script if Bruno version supports it, otherwise add to each `.bru` file
- Environment variables persist across requests within a session — perfect for chaining
- All URLs must use `{{baseUrl}}` prefix, never hardcoded `localhost`
- The Login request should be the first in the sequence (seq: 0) so developers run it first
- Include a `README` note in the main project README about opening the `bruno/` folder in Bruno app

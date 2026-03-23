# Task 06: Activity Feed with Grouping

**Assignee:** Audit & Feed Teammate
**Priority:** High
**Estimated Time:** 2.5 hours
**Dependencies:** Task 05

---

## Objective

Build an activity feed API that groups audit log entries into human-readable activity summaries, similar to social media notification feeds. Grouping logic should aggregate events by user + item + 5-minute time window.

## Grouping Rules

Events are grouped when ALL three conditions are met:
1. **Same user** performed the actions
2. **Same Item** is affected (including that item's variants)
3. Actions occurred **within a 5-minute time window**

## API Endpoints

| Method | Route                               | Description                        |
|--------|-------------------------------------|------------------------------------|
| GET    | `/api/activity-feed`                | Get grouped activity feed          |
| GET    | `/api/activity-feed/item/:itemId`   | Get feed for a specific item       |
| GET    | `/api/activity-feed/user/:userId`   | Get feed for a specific user       |

### Query Parameters

- `branchId` (optional) — filter by branch
- `page` / `limit` — pagination (default: page=1, limit=20)
- `from` / `to` — date range filter

## Grouped Activity Response Format

```json
{
  "data": [
    {
      "groupId": "uuid",
      "userId": "user1",
      "userName": "John",
      "itemId": "item123",
      "itemName": "Chicken Burger",
      "branchId": "branch1",
      "summary": "John updated selling price of Chicken Burger (Variants: L, XL, XXL)",
      "actions": [
        {
          "action": "UPDATE",
          "entityType": "VARIANT",
          "entityName": "L",
          "changes": [
            { "attribute": "sellingPrice", "oldValue": "10.00", "newValue": "12.00" }
          ],
          "timestamp": "2025-01-15T10:30:00Z"
        },
        {
          "action": "UPDATE",
          "entityType": "VARIANT",
          "entityName": "XL",
          "changes": [
            { "attribute": "sellingPrice", "oldValue": "14.00", "newValue": "16.00" }
          ],
          "timestamp": "2025-01-15T10:31:00Z"
        }
      ],
      "actionCount": 2,
      "timeWindow": {
        "start": "2025-01-15T10:30:00Z",
        "end": "2025-01-15T10:31:00Z"
      }
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 45, "totalPages": 3 }
}
```

## Acceptance Criteria

- [ ] Create `src/services/activityFeed.service.ts` with grouping logic
- [ ] Create `src/controllers/activityFeed.controller.ts`
- [ ] Create `src/routes/activityFeed.routes.ts`
- [ ] Implement grouping using MongoDB aggregation pipeline:
  1. Sort by timestamp descending
  2. Group by `userId + parentEntityId/entityId(for items) + 5-min bucket`
  3. Aggregate changes within each group
  4. Generate human-readable summary strings
- [ ] **Summary generation** — produce natural language summaries:
  - `"John updated selling price of Chicken Burger (Variants: L, XL, XXL)"`
  - `"John updated selling price and quantity of Chicken Burger"`
  - `"John created Chicken Burger with 3 variants"`
  - `"John deleted variant XL from Chicken Burger"`
- [ ] Efficient pagination using cursor-based or offset-based approach
- [ ] Support sorting: newest first (default)
- [ ] Time-window grouping: bucket = `floor(timestamp / 5min)`

## Technical Notes

- **Aggregation Pipeline Approach:** Use MongoDB's `$group` with computed bucket key:
  ```javascript
  {
    $group: {
      _id: {
        userId: "$userId",
        itemId: { $ifNull: ["$parentEntityId", "$entityId"] },
        timeBucket: {
          $subtract: [
            "$timestamp",
            { $mod: [{ $toLong: "$timestamp" }, 300000] } // 5 min in ms
          ]
        }
      }
    }
  }
  ```
- Consider a **read model** (materialized view) if aggregation becomes too slow — pre-compute groups on write
- Summary generation should handle edge cases: single change, multiple attributes on one variant, changes across many variants
- Index on `{ timestamp: -1, userId: 1 }` is critical for feed performance

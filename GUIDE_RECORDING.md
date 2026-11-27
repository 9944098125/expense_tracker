# 30-Minute Annotation Recording Walkthrough: Expense Tracker Audit & Triage

## The Core Idea (Fits Maven's "Audit & Exception Triage" Prompt)
You inherited an Express + TypeScript Expense Tracker API backed by a messy MongoDB `expenses` collection (`32` documents). Over multiple app versions (v1 webhooks, CSV imports, v2 UI), the collection accumulated **4 distinct classes of schema inconsistency**, while the Express controller (`src/controllers/expenseController.ts`) still writes unnormalized legacy payloads and runs aggregations that silently miscalculate totals.

Your 25–30 minute goal:
1. **Audit in MongoDB Compass (0–8 min):** Use Compass Schema & Aggregations tabs to surface the 4 inconsistency types and quantify which documents violate the target schema.
2. **Triage & Apply Validation in Compass (8–15 min):** Decide which records to migrate vs. tolerate via `validationLevel: "moderate"` / `validationAction: "warn"` -> `"error"`, and apply a `$jsonSchema` validator in Compass.
3. **Fix Controller Bugs & Align API Writes (15–26 min):** Update `src/controllers/expenseController.ts` to normalize incoming writes, fix broken monthly totals & filters, guard `ObjectId` & state transitions, and surface MongoDB error code `121` cleanly.
4. **Verify Against Live Requests (26–30 min):** Test valid v2 payloads, legacy payloads, and invalid payloads against the tightened Compass validation rules.

---

## Step 1: Audit Queries to Run in MongoDB Compass (Aggregations Tab)

### A. Scan `amount` type & sign inconsistencies
```js
[
  {
    $project: {
      amountType: { $type: "$amount" },
      isNegative: {
        $cond: [{ $and: [{ $isNumber: "$amount" }, { $lt: ["$amount", 0] }] }, true, false]
      },
      amount: 1
    }
  },
  {
    $group: {
      _id: { type: "$amountType", negative: "$isNegative" },
      count: { $sum: 1 },
      samples: { $push: "$amount" }
    }
  }
]
```

### B. Scan date field drift (`spentAt` Date vs string vs `date` vs missing)
```js
[
  {
    $group: {
      _id: {
        spentAtType: { $type: "$spentAt" },
        hasLegacyDate: { $gt: [{ $type: "$date" }, "missing"] }
      },
      count: { $sum: 1 }
    }
  }
]
```

### C. Scan `category` & `status` / `approved` drift
```js
[
  {
    $group: {
      _id: {
        category: "$category",
        status: "$status",
        approved: "$approved"
      },
      count: { $sum: 1 }
    }
  },
  { $sort: { count: -1 } }
]
```

---

## Step 2: Target `$jsonSchema` Validator for MongoDB Compass (Validation Tab)

Apply in Compass -> `expenses` -> **Validation** tab (`validationAction: "error"`, `validationLevel: "strict"` after cleanup, or `"warn"` / `"moderate"` during rollout):

```json
{
  "$jsonSchema": {
    "bsonType": "object",
    "required": ["title", "merchant", "amount", "currency", "type", "category", "status", "paidBy", "spentAt"],
    "properties": {
      "title": { "bsonType": "string", "minLength": 1 },
      "merchant": { "bsonType": "string", "minLength": 1 },
      "amount": { "bsonType": ["double", "int", "decimal"], "minimum": 0.01 },
      "currency": { "enum": ["USD", "EUR", "GBP", "INR"] },
      "type": { "enum": ["expense", "refund"] },
      "category": { "enum": ["food", "travel", "software", "equipment", "utilities", "other"] },
      "status": { "enum": ["pending", "approved", "rejected", "reimbursed"] },
      "paidBy": {
        "bsonType": "object",
        "required": ["userId", "name"],
        "properties": {
          "userId": { "bsonType": "string" },
          "name": { "bsonType": "string" }
        }
      },
      "spentAt": { "bsonType": "date" },
      "tags": {
        "bsonType": "array",
        "items": { "bsonType": "string" }
      }
    }
  }
}
```

---

## Step 3: Controller Bugs & Improvements to Walk Through (`src/controllers/expenseController.ts`)

1. **`createExpense` (`POST /api/expenses`)**: Spreads `req.body` raw into `insertOne`, allowing string amounts, string dates, string `paidBy`, comma-joined `tags`, and `description` instead of `title`. Swallows MongoDB validation error `code === 121` as `500` instead of returning `422`.
2. **`getMonthlySummary` (`GET /api/expenses/summary`)**: Matches only BSON `Date` on `spentAt` (drops string `spentAt`, legacy `date`, and missing `spentAt`), uses `$sum: "$amount"` (silently treats strings as `0`), and fails to subtract `type: "refund"` expenses.
3. **`getExpenseById` (`GET /api/expenses/:id`)**: Missing `ObjectId.isValid(id)` guard — throws `BSONError` (`500`) instead of `400 Bad Request`.
4. **`updateExpenseStatus` (`PATCH /api/expenses/:id/status`)**: Missing `ObjectId.isValid`, no status allowlist or state-transition rules (e.g. `reimbursed -> pending`), and leaves legacy `approved: boolean` out of sync.
5. **`listExpenses` (`GET /api/expenses`)**: Case-sensitive exact `category` filter, `userId` ignores legacy string `paidBy` and `employeeId`, and `limit` is uncapped/unvalidated.
6. **`bulkImportExpenses` (`POST /api/expenses/bulk`)**: No row normalization and uses default `ordered: true` in `insertMany`, aborting the entire batch on the first validation failure instead of returning per-row diagnostics.

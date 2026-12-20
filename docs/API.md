# SpendSense REST API Reference

Base URL (local dev): `http://localhost:5000/api`  
Protected routes require: `Authorization: Bearer <JWT_TOKEN>`

---

## Health

### `GET /health`
Checks whether the Express API is running.

**Response (`200 OK`)**
```json
{
  "success": true,
  "service": "spendsense-api",
  "status": "ok",
  "timestamp": "2026-04-12T10:00:00.000Z"
}
```

---

## Authentication

### `POST /auth/register`
Creates a new user account and returns a signed JWT.

**Body**
```json
{
  "name": "Alex Morgan",
  "email": "alex@example.com",
  "password": "Password123",
  "currency": "USD"
}
```
- **201 Created**: `{ success: true, data: { token, user } }`
- **400 Bad Request**: Validation errors array
- **409 Conflict**: Email already registered

### `POST /auth/login`
Authenticates an existing user.

**Body**
```json
{
  "email": "demo@spendsense.app",
  "password": "DemoPassword1"
}
```
- **200 OK**: `{ success: true, data: { token, user } }`
- **401 Unauthorized**: Invalid email or password

### `GET /auth/me` *(Protected)*
Returns the authenticated user profile (password excluded).

### `PATCH /auth/me` *(Protected)*
Updates `name` and/or `currency` (`USD`, `INR`, `EUR`, `GBP`).

---

## Transactions *(All Protected)*

### `GET /transactions`
Lists transactions belonging to the authenticated user with filtering, sorting, and pagination.

**Query Params**
| Param | Example | Notes |
| --- | --- | --- |
| `month` | `2026-04` | Filters UTC month (`YYYY-MM`) |
| `startDate` / `endDate` | `2026-04-01` | ISO date range (used if `month` omitted) |
| `type` | `expense` | `income` or `expense` |
| `category` | `Food` | Category name or `all` |
| `search` | `grocery` | Case-insensitive regex-safe search across title, notes, category |
| `sortBy` | `date` | `date`, `amount`, `title`, `createdAt` |
| `sortOrder` | `desc` | `asc` or `desc` |
| `page` | `1` | Positive integer (default `1`) |
| `limit` | `12` | `1`–`100` (default `15`) |

**Response (`200 OK`)**
```json
{
  "success": true,
  "data": {
    "items": [],
    "pagination": { "page": 1, "limit": 12, "total": 14, "totalPages": 2 }
  }
}
```

### `GET /transactions/export`
Accepts the same filter params as `GET /transactions` and streams a CSV download (`text/csv`). Formula prefixes (`=`, `+`, `-`, `@`) are neutralized to prevent CSV injection.

### `GET /transactions/:id`
Returns a single transaction owned by the user (`400` on invalid ObjectId, `404` if missing or owned by another user).

### `POST /transactions`
Creates a transaction.
```json
{
  "title": "Weekly Groceries",
  "amount": 120.5,
  "type": "expense",
  "category": "Food",
  "date": "2026-04-10",
  "paymentMethod": "Card",
  "notes": "Fresh produce"
}
```

### `PUT /transactions/:id`
Partially or fully updates a transaction owned by the user.

### `DELETE /transactions/:id`
Deletes a transaction owned by the user.

---

## Budgets *(All Protected)*

### `GET /budgets?month=YYYY-MM`
Lists monthly category budgets enriched with actual spending computed via MongoDB aggregation.

Each item includes:
- `spent`, `limitAmount`, `remaining`, `percentage`
- `status`: `on_track` (< 80%), `warning` (80%–99.9%), or `exceeded` (≥ 100%)

### `PUT /budgets`
Creates or updates (upserts) a budget for `{ category, month, limitAmount }`.

### `DELETE /budgets/:id`
Deletes a budget rule (leaves transactions intact).

---

## Dashboard *(Protected)*

### `GET /dashboard/summary?month=YYYY-MM`
Runs parallel MongoDB aggregations to return:
- `summary`: `totalIncome`, `totalExpenses`, `netSavings`, `savingsRate`, `transactionCount`, `budgetAlertCount`
- `categoryBreakdown`: expense totals and shares per category
- `monthlyTrend`: 6-month income vs expense series ending at `month`
- `budgetAlerts`: categories currently in `warning` or `exceeded` state
- `recentTransactions`: 6 latest entries for the selected month

---

## Error Format

All errors return a consistent JSON structure:
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "amount", "message": "Amount must be a number greater than 0" }]
}
```

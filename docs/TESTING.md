# Testing Strategy, Verification Matrix & Known Limitations

## Automated Tests

Run the full automated suite from the repository root:

```bash
npm test
```

The backend uses **Vitest**, **Supertest**, and **mongodb-memory-server**, so every integration test executes against a real, isolated MongoDB instance without requiring external setup.

### Unit Tests (`server/tests/unit.test.mjs`)
- CSV cell escaping (commas, quotes, newlines).
- CSV formula-injection neutralization (`=`, `+`, `-`, `@`).
- Budget threshold classification (`on_track` < 80%, `warning` 80–99.9%, `exceeded` ≥ 100%).
- `YYYY-MM` validation, UTC month range boundaries, and multi-year recent-month generation.

### Integration Tests (`server/tests/api.test.mjs`)
- `GET /api/health` returns `200 OK` and unknown routes return JSON `404`.
- User registration hashes passwords, omits `password` from responses, rejects duplicate emails (`409`), and verifies login credentials (`401`).
- Protected routes reject unauthenticated requests (`401`).
- Full Transaction CRUD lifecycle (`POST`, `GET` with filters/search, `PUT`, `GET /export` CSV, `DELETE`).
- Validation rejects negative amounts and short titles (`400` with field errors).
- Invalid MongoDB ObjectIds return `400`.
- Cross-user ownership isolation prevents User B from reading User A's transactions (`404`).
- Budget upsert calculates accurate spent/percentage/status from MongoDB aggregations.
- Dashboard summary returns accurate KPI totals, category breakdown, 6-month trend array, and budget alerts.

> **Environment Note:** At authoring time, Node.js, Git, and MongoDB were not yet installed in the local Windows environment, so `npm install` and `npm test` must be executed after installing Node.js LTS. Record your actual test run output below once executed.

---

## Manual End-to-End Verification Checklist

1. **Auth Flow**
   - Register a new user with weak password → verify inline validation error.
   - Register a valid user → verify redirect to `/dashboard` and session survives page refresh.
   - Sign out and sign in with seeded demo credentials (`demo@spendsense.app` / `DemoPassword1`).
2. **Dashboard Flow**
   - Confirm KPI cards match seeded income, expenses, and net savings for current month.
   - Switch months with the Month Picker → verify charts, alerts, and recent list update.
   - Switch preferred currency in sidebar → verify symbols update across pages and persist on reload.
3. **Transactions Flow**
   - Add an expense and verify it appears in the ledger and updates Dashboard KPIs.
   - Test search, type filter, category filter, and sorting combinations.
   - Edit a transaction's amount and confirm Dashboard & Budgets reflect the change.
   - Delete the final transaction on page 2 → verify automatic fallback to page 1.
   - Export CSV and open in Excel/Sheets to confirm proper formatting.
4. **Budgets Flow**
   - Create a budget below current category spending → confirm `Exceeded` red badge.
   - Edit the limit so spending falls between 80%–99% → confirm `Warning` amber badge.
   - Delete a budget → confirm transactions remain untouched.
5. **Responsive UI**
   - Resize browser to ~375px width → verify mobile topbar drawer opens and tables scroll horizontally without clipping.

---

## Documented Fixes & Edge Cases Addressed During Review

1. **Pagination Empty-Page Bug**: Fixed `TransactionsPage.jsx` so deleting the last visible item on page `N > 1` automatically steps back to page `N - 1` instead of showing a misleading empty table.
2. **Modal Reset Stability**: Memoized `existingCategories` in `BudgetsPage.jsx` so parent re-renders don't reset the `BudgetModal` form unexpectedly.
3. **CSV Formula Injection**: Added `FORMULA_PREFIX` sanitization in `server/src/utils/csv.js` so user-supplied values starting with `=`, `+`, `-`, or `@` are neutralized.
4. **Safe Regex Search**: Escaped user search input before constructing `RegExp` in `transactionController.js` to avoid syntax crashes on special characters like `(` or `[`.
5. **UTC Month Boundaries**: Used UTC date math in `server/src/utils/date.js` so transactions near midnight on month boundaries don't shift between months across timezones.

---

## Known Limitations

- Password reset / email verification flows are not implemented.
- Currency switching updates display formatting only (no live exchange-rate conversion).
- Recurring transactions (e.g., automated monthly rent entries) are not yet supported.
- JWT tokens are stored in `localStorage` for SPA simplicity rather than HttpOnly cookies.

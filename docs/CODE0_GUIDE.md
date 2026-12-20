# Code0 VS Code Extension Usage Guide (Assessment Rubric: 15%)

Your assessment requires genuinely using the **Code0 VS Code Extension**:
https://marketplace.visualstudio.com/items?itemName=frigga.code0

and documenting **3–5 specific activities** in `README.md` showing:
1. How Code0 helped.
2. What you independently verified.
3. The final outcome.

---

## Step 1: Install & Open Code0 in VS Code
1. Install Node.js LTS and Git, then open `d:\ProjectAG\Antigravity_company_project` in VS Code.
2. Open the Extensions view (`Ctrl+Shift+X`), search for **Code0** (`frigga.code0`), and install it.
3. Sign in / configure Code0 per its extension instructions.

---

## Step 2: Run 3–5 Real Development Activities With Code0

Here are 5 practical, high-impact activities tailored to this repo. Complete 3–5 of them, verify the changes yourself, commit them to Git, and record your real notes in `README.md`:

### Activity 1 — Application Understanding & Architecture Audit
- **Prompt to ask Code0:** *"Explain how authentication, MongoDB aggregation in `dashboardController.js`, and budget status computation flow end-to-end in this repository. Point out any edge cases or missing indexes."*
- **Independent Verification:** Compare Code0's explanation against `server/src/middleware/auth.js`, `server/src/controllers/dashboardController.js`, and `server/src/models/Transaction.js`.
- **Outcome:** Record any insight you acted on (or confirmed).

### Activity 2 — Backend Feature / Validation Enhancement
- **Prompt to ask Code0:** *"Add validation so expense transactions cannot be created with income-only categories (e.g., Salary) and vice versa, in both `transactionRoutes.js` and `TransactionModal.jsx`."*
- **Independent Verification:** Run `npm test` and test submitting a mismatched category via API (`curl`/Postman) and UI.
- **Outcome:** Stronger domain integrity between transaction types and categories.

### Activity 3 — Debugging / Test Expansion
- **Prompt to ask Code0:** *"Review `server/tests/api.test.mjs` and add integration tests covering malformed JSON bodies, invalid `month` query params, budget deletion, and updating user currency via `PATCH /api/auth/me`."*
- **Independent Verification:** Run `npm test` and confirm all new assertions pass (and inspect each assertion to make sure it actually checks the right status codes and bodies).
- **Outcome:** Record exact test count before vs. after.

### Activity 4 — Refactoring & Code Quality
- **Prompt to ask Code0:** *"Refactor `server/src/controllers/transactionController.js` or `client/src/pages/TransactionsPage.jsx` to extract any repeated logic (for example, category validation or filter state management) without altering behavior."*
- **Independent Verification:** Run `npm test`, `npm run build`, and manually test search/filter/pagination/CSV export in the browser.
- **Outcome:** Document what became cleaner/easier to maintain.

### Activity 5 — Frontend UX / Accessibility Improvement
- **Prompt to ask Code0:** *"Review `client/src/components/Modal.jsx` and `client/src/pages/DashboardPage.jsx` for keyboard accessibility, focus management, or chart empty states, and propose improvements."*
- **Independent Verification:** Test modal navigation with keyboard (`Tab`, `Shift+Tab`, `Escape`) and verify visually across desktop and mobile viewports.
- **Outcome:** Document the specific accessibility/UX upgrade shipped.

---

## Step 3: Update `README.md`
Replace the placeholder rows in the **AI Development Experience (Code0)** table in `README.md` with your real notes, exact files touched, and verification evidence (e.g., test output or screenshots).

# SpendSense — Personal Finance & Budget Tracker

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application that helps individuals and students track monthly income and expenses, set category-level spending budgets with automatic threshold alerts, visualize cashflow trends, and export filtered financial records.

> **Repository:** `https://github.com/vinayy-1/SpendSense/blob/main/README.md`  
> **Live Demo / Walkthrough:** `<ADD_DEMO_VIDEO_OR_HOSTED_URL_IF_APPLICABLE>`

---

## Problem Statement

Most people only discover they have overspent on categories like food, shopping, or entertainment at the end of the month. Spreadsheets require manual upkeep and rarely surface live trends or proactive warnings.

**SpendSense** solves this by providing a clean, single-workspace web app where users can:
- Log income and expenses quickly with categories, payment methods, and notes.
- Set monthly category budgets that automatically flag **Warning (≥ 80%)** and **Exceeded (≥ 100%)** states.
- Inspect real-time cashflow trends and category breakdowns generated with MongoDB aggregation pipelines.
- Filter, sort, paginate, and safely export their ledger to CSV.

---

## Key Features & User Workflows

- **Authentication & Data Isolation**
  - User registration, sign-in, persistent sessions (JWT), and bcrypt password hashing.
  - Per-user data isolation: every transaction and budget query is scoped to `req.user._id`.
  - Switchable display currency (`USD`, `INR`, `EUR`, `GBP`) stored on the user profile.
- **Interactive Dashboard (`/dashboard`)**
  - Month selector with 4 KPI cards: *Total Income*, *Total Expenses*, *Net Savings & Savings Rate*, and *Budget Alerts*.
  - 6-month **Income vs. Expenses** bar chart and **Expense Breakdown** donut chart (Recharts).
  - Live budget alert strip and recent transaction feed.
- **Transactions Ledger (`/transactions`)**
  - Full CRUD (add, edit, delete with confirmation dialog).
  - Debounced live search (title, category, notes), type/category/month filters, sorting (newest/oldest/highest/lowest), and server-side pagination.
  - Safe CSV export (`GET /api/transactions/export`) with formula-injection protection.
- **Monthly Budgets (`/budgets`)**
  - Create, update (upsert per user + category + month), and delete monthly category limits.
  - Real-time actual spending computed via MongoDB `$aggregate`, showing remaining amount, utilization percentage, and visual status bars.
- **Validation, Security & Error Handling**
  - Dual-layer validation (client-side form checks + server-side `express-validator` + Mongoose schema validation).
  - Centralized Express error middleware handling `CastError` (400), duplicate keys `11000` (409), `ValidationError` (400), malformed JSON (400), JWT failures (401), and unknown routes (404).
  - Security headers (`helmet`), CORS configuration, regex escaping on search queries, and safe CSV cell escaping.

---

## Technologies Used

| Layer | Technology |
| --- | --- |
| **Database** | MongoDB, Mongoose 8 (indexes, aggregation pipelines) |
| **Backend** | Node.js, Express.js 4, `jsonwebtoken`, `bcryptjs`, `express-validator`, `helmet`, `cors`, `morgan` |
| **Frontend** | React 18, Vite 6, React Router 6, Recharts, Lucide React |
| **Testing** | Vitest, Supertest, `mongodb-memory-server` |
| **AI Dev Tool** | [Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) |

---

## Application Architecture

```text
Antigravity_company_project/
├── package.json                 # Root helper scripts (dev, build, seed, test)
├── scripts/dev.js               # Cross-platform runner for server + client
├── docs/
│   ├── API.md                   # Complete REST API reference
│   ├── TESTING.md               # Test plan, workflow verification & limitations
│   └── CODE0_GUIDE.md           # Code0 usage checklist & activity template
├── server/
│   ├── .env.example
│   ├── vitest.config.mjs
│   ├── src/
│   │   ├── config/              # Environment loading & MongoDB connection
│   │   ├── constants/           # Shared categories, payment methods, types
│   │   ├── models/              # User, Transaction, Budget schemas + indexes
│   │   ├── middleware/          # JWT auth guard, validation, error handler
│   │   ├── utils/               # AppError, asyncHandler, date, CSV, budget helpers
│   │   ├── controllers/         # Auth, Transactions, Budgets, Dashboard logic
│   │   ├── routes/              # Express routers with request validation
│   │   ├── app.js               # Express app factory (testable via Supertest)
│   │   ├── server.js            # HTTP server entry + graceful shutdown
│   │   └── seed.js              # Idempotent demo account & 6-month dataset seed
│   └── tests/
│       ├── unit.test.mjs        # CSV safety, date bounds, budget threshold logic
│       └── api.test.mjs         # End-to-end API integration tests (in-memory DB)
└── client/
    ├── .env.example
    ├── vite.config.js           # Dev proxy (/api -> http://localhost:5000)
    └── src/
        ├── api/client.js        # Fetch wrapper with JWT & error handling
        ├── context/             # AuthContext & ToastContext
        ├── constants/           # Categories & color palette
        ├── utils/               # Currency, date & month helpers
        ├── components/          # Layout, Modal, ConfirmDialog, StatCard, Modals
        └── pages/               # Login, Register, Dashboard, Transactions, Budgets
```

```mermaid
flowchart LR
    React["React SPA (Vite :5173)"] -->|"/api/* (JWT Bearer)"| Express["Express REST API (:5000)"]
    Express --> Auth["JWT Auth & Validation Middleware"]
    Auth --> Controllers["Controllers & Aggregation Pipelines"]
    Controllers --> Mongoose["Mongoose ODM"]
    Mongoose --> MongoDB[("MongoDB")]
```

---

## Setup & Installation

### Prerequisites
- **Node.js** `>= 18.x` and **npm**
- **MongoDB** (local MongoDB Community Server OR a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)
- **Git**

### 1. Clone the Repository
```bash
git clone <ADD_YOUR_PUBLIC_GITHUB_REPO_URL>
cd Antigravity_company_project
```

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Configure Environment Variables
Copy the example environment file for the server and update `MONGODB_URI` and `JWT_SECRET`:

```bash
# macOS / Linux
cp server/.env.example server/.env

# Windows PowerShell
Copy-Item server/.env.example server/.env
```

Example `server/.env`:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/spendsense
JWT_SECRET=change_this_to_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

*(Optional)* In development, Vite automatically proxies `/api` requests to `http://localhost:5000`. If you deploy the frontend separately, copy `client/.env.example` to `client/.env` and set `VITE_API_URL`.

### 4. Seed Demo Data (Recommended)
```bash
npm run seed
```
This creates an idempotent demo account with 6 months of realistic transactions and current-month budgets:
- **Email:** `demo@spendsense.app`
- **Password:** `DemoPassword1`

---

## Running the Application

Start both the Express API (`:5000`) and React frontend (`:5173`) together:
```bash
npm run dev
```

Or run them in separate terminals:
```bash
npm run dev:server   # API at http://localhost:5000 (health: /api/health)
npm run dev:client   # UI  at http://localhost:5173
```

Build the frontend for production:
```bash
npm run build
```

---

## Testing & Verification

Run the automated backend unit and API integration tests (uses `mongodb-memory-server`, so no local MongoDB instance is required to run tests):
```bash
npm test
```

See [docs/TESTING.md](docs/TESTING.md) for the full test matrix, manual workflow verification steps, and documented known limitations.  
See [docs/API.md](docs/API.md) for endpoint payloads and response formats.

---

## Screenshots / Demonstration

> After running the app locally with seeded data, capture screenshots into `docs/screenshots/` and replace the placeholders below:

- **Login Screen:** `![Login](docs/screenshots/login.png)` *(add after capture)*
- **Dashboard (KPIs & Charts):** `![Dashboard](docs/screenshots/dashboard.png)` *(add after capture)*
- **Transactions Ledger & Filters:** `![Transactions](docs/screenshots/transactions.png)` *(add after capture)*
- **Monthly Budgets & Alerts:** `![Budgets](docs/screenshots/budgets.png)` *(add after capture)*

---

## AI Development Experience (Code0)

This assessment requires genuinely using the **[Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0)** and documenting **3–5 specific development activities** where it helped, what you independently verified, and the final outcome.

> **Note:** Initial project scaffolding was assisted by an AI coding assistant. Complete the table below with **your actual sessions inside VS Code using Code0** before submitting (see [docs/CODE0_GUIDE.md](docs/CODE0_GUIDE.md) for 5 concrete, high-value tasks you can run with Code0 on this codebase).

| # | Development Activity | How Code0 Helped | Independent Verification | Final Outcome |
| - | --- | --- | --- | --- |
| 1 | *e.g., Codebase walkthrough & architecture review* | *<Fill in after using Code0>* | *<How you verified accuracy>* | *<Result / change made>* |
| 2 | *e.g., Enhancing API validation or edge-case handling* | *<Fill in after using Code0>* | *<Test / manual check>* | *<Result / change made>* |
| 3 | *e.g., Debugging / refactoring MongoDB aggregation* | *<Fill in after using Code0>* | *<Test / query output check>* | *<Result / change made>* |
| 4 | *e.g., Adding unit/integration tests for edge cases* | *<Fill in after using Code0>* | *<npm test output>* | *<Result / change made>* |
| 5 | *(Optional) Frontend accessibility / UX refinement* | *<Fill in after using Code0>* | *<Browser check>* | *<Result / change made>* |

---

## Known Limitations

- **No password-reset or email verification flow** (out of scope for a single-user assessment prototype).
- **Single-currency storage**: changing the preferred currency updates display formatting symbols without live FX conversion.
- **No recurring transaction automation**: recurring bills (e.g., rent/subscriptions) are entered manually or cloned.
- **LocalStorage JWT storage**: suitable for a demo/assessment SPA; a production deployment should consider HttpOnly, SameSite cookies with CSRF protection.

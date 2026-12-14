# CloudLens — Cloud Cost Intelligence & FinOps Platform

CloudLens is a full-stack Cloud Cost Intelligence and FinOps web application for multi-dimensional AWS spend visibility, resource-level anomaly detection, budget guardrail enforcement, optimization insights, and financial reporting.

> **Synthetic Dataset Notice:** CloudLens runs on a realistic synthetic AWS billing dataset (**January 2023 – November 2026**, `126,548` billing line items, `$1,798,711.79` total spend) stored in Neon PostgreSQL — no live AWS account or paid cloud APIs are required.

---

## Tech Stack

- **Frontend:** React 19 + Vite + plain JavaScript/JSX (no TypeScript), React Router, Lucide Icons
- **Backend:** Node.js + Express (modular monolith, ES Modules, `/api/v1` REST API)
- **Database:** Neon PostgreSQL (`pg` connection pool with SSL, parameterized SQL, user-level isolation)
- **Authentication:** JWT (`jsonwebtoken`) + `bcryptjs` password hashing + `ProtectedRoute` guards

---

## Repository Structure

```text
CloudLens/
├── frontend/
│   ├── vite.config.js               # Dev server (5173) + /api proxy -> http://127.0.0.1:5001
│   └── src/
│       ├── components/              # AppSidebar, DashboardHeader, ProtectedRoute, charts, KPIs
│       ├── pages/                   # All 12 pages (Landing, Auth, Overview, Costs, Budgets, etc.)
│       ├── services/
│       │   ├── apiClient.js         # Centralized HTTP client (JWT Bearer + 401 expiry events)
│       │   ├── api/                 # Domain API modules (auth, overview, costs, budgets, anomalies, providers, reports)
│       │   └── costRepository.js    # Normalized data access layer for UI pages
│       └── router.jsx               # Public & ProtectedRoute definitions
├── backend/
│   ├── config/                      # env.js, db.js (Neon pooled & direct connections)
│   ├── controllers/                 # Request/response handlers (auth, overview, costs, budgets, anomalies, etc.)
│   ├── models/                      # PostgreSQL data-access & SQL queries (user, cost, budget, anomaly, provider)
│   ├── routes/                      # Express /api/v1 routers & centralized routes/index.js
│   ├── services/                    # CSV ingestion & synthetic dataset parser services
│   ├── middleware/                  # JWT authMiddleware, errorHandler, notFoundHandler
│   ├── seeds/                       # Demo user & budget seeder
│   ├── utils/                       # AppError, request validation helpers
│   ├── database/migrations/         # PostgreSQL DDL migrations (001, 002, 003)
│   ├── data/mock-aws/               # Original (2023–2024) & synthetic (2026) AWS billing CSVs + dataset report
│   ├── scripts/                     # Synthetic 2026 CSV generator & import scripts
│   ├── tests/                       # Automated backend & Neon integration tests (18 tests)
│   ├── app.js                       # Express app & /api/v1 route mounting
│   └── server.js                    # HTTP server entry point (0.0.0.0 binding)
├── docs/                            # PRD, HLD, LLD, API_SPEC, DATA_MODEL, TESTING_GUIDE, PROJECT_LOG
├── API_INTEGRATION_MAP.md           # Complete 12-page frontend-to-backend integration & gap map
├── PROJECT_LOG.md                   # Canonical session-by-session engineering log
└── README.md
```

---

## Application Pages (12 Routes)

| Route | Page | Capabilities |
|---|---|---|
| `/` | Landing Page | Product overview, FinOps architecture, and ROI preview |
| `/login` | Sign In | JWT authentication via `/api/v1/auth/login` with post-login redirect |
| `/signup` | Sign Up | Account registration via `/api/v1/auth/register` |
| `/overview` | Executive Overview | Live KPIs, Nov 2026 default (`$88,335.93` spend vs `$95,000` budget), month selector, service scan |
| `/costs` | Cost Explorer | Period (`from`/`to`), Service, Region, Environment, and Team filters, trends chart, server pagination, CSV export |
| `/budgets` | Budgets & Alerting | Overall `$95k` cap vs `$143k` combined policy ceilings, utilization bars, Create/Edit/Delete policies |
| `/anomalies` | Anomaly Detection | Resource-level 30-day baseline detection across 8 AWS services, triage workflow, on-demand scan |
| `/optimization` | Optimization | Dynamic cost-saving recommendations computed from Neon `cost_records` |
| `/reports` | Reports & Exports | Executive Summary, Service Breakdown, Team Allocation, and Daily Trend reports + CSV export |
| `/integrations` | Integrations | Connected `AWS Demo Account` and live `billing_imports` history from Neon PostgreSQL |
| `/notifications` | Notifications | Live alert feed derived from anomalies, budget thresholds, and billing imports |
| `/settings` | Settings | Authenticated profile from `/api/v1/auth/me` + browser-persisted UI preferences |

---

## Getting Started

### Prerequisites
- Node.js 20+ and npm
- A Neon PostgreSQL database (`DATABASE_URL` and `DIRECT_URL` configured in `backend/.env`)

### 1. Install Dependencies
```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment
Configure `backend/.env` with your Neon connection strings, `JWT_SECRET`, and `PORT=5001` (port `5001` is recommended on macOS because AirPlay Receiver / `ControlCenter` listens on port `5000`).

### 3. Run Backend & Frontend
```bash
# Terminal 1 — Backend API (http://127.0.0.1:5001)
npm --prefix backend run dev

# Terminal 2 — Frontend Dev Server (http://localhost:5173, proxies /api -> 127.0.0.1:5001)
npm --prefix frontend run dev
```

### 4. Demo Account
- **Email:** `demo@cloudlens.local` (`Alex Morgan`, `AWS Demo Account`)
- **Dataset Coverage:**
  - `2023-01-01` – `2024-06-30`: `66,427` rows (`$926,159.01`)
  - `2026-01-01` – `2026-11-30`: `60,121` rows (`$872,552.78`, November 2026 = `$88,335.93`)

---

## Build & Testing

```bash
# Frontend production build
npm --prefix frontend run build

# Backend automated test suite (18 tests against Neon PostgreSQL & local readiness)
npm --prefix backend test
```

---

## Key API Endpoints (`/api/v1`)

- **Health:** `GET /api/v1/health`, `GET /api/v1/db-test`
- **Auth:** `POST /api/v1/auth/login`, `POST /api/v1/auth/register`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`
- **Overview:** `GET /api/v1/overview`, `POST /api/v1/overview/scan`
- **Costs:** `GET /api/v1/costs`, `GET /api/v1/costs/trends`, `GET /api/v1/costs/dimensions`
- **Budgets:** `GET /api/v1/budgets`, `POST /api/v1/budgets`, `PATCH /api/v1/budgets/:id`, `DELETE /api/v1/budgets/:id`
- **Anomalies:** `GET /api/v1/anomalies`, `POST /api/v1/anomalies/scan`, `PATCH /api/v1/anomalies/:id`
- **Recommendations:** `GET /api/v1/recommendations`
- **Providers:** `GET /api/v1/providers`, `POST /api/v1/providers/aws/sync`

---

## Documentation

- [API_INTEGRATION_MAP.md](API_INTEGRATION_MAP.md) — Frontend-to-backend endpoint contracts and documented V1 boundaries
- [PROJECT_LOG.md](PROJECT_LOG.md) — Complete engineering progress log
- [docs/TESTING_GUIDE.md](docs/TESTING_GUIDE.md) — Testing and verification guide

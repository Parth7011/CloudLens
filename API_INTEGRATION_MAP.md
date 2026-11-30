# CloudLens — Frontend & Backend API Integration Map (V1)

**Base URL:** `import.meta.env.VITE_API_BASE_URL || '/api/v1'` (proxied to `http://127.0.0.1:5001` in Vite dev)  
**Authentication:** Bearer JWT (`Authorization: Bearer <token>`) signed with `HS256` (`sub` claim = `user.id`).  
**Middleware:** `authenticateToken` (strict) on `/api/v1/auth/me`; `optionalAuthenticateToken` on `/api/v1/overview`, `/api/v1/costs`, `/api/v1/budgets`, `/api/v1/anomalies`, `/api/v1/recommendations` (enforces valid JWT when provided, falls back to demo user `demo@cloudlens.local` when unauthenticated).

---

## 1. Frontend Page-to-Backend Endpoint Mapping (All 12 Pages)

| # | Frontend Page | Route | Backend Endpoint(s) | Auth | Status |
| :---: | :--- | :--- | :--- | :---: | :--- |
| 1 | **Executive Overview** | `/overview` | `GET /api/v1/overview`<br>`POST /api/v1/overview/scan` | Optional / Bearer JWT | **Live (PostgreSQL)** |
| 2 | **Cost Explorer** | `/costs` | `GET /api/v1/costs`<br>`GET /api/v1/costs/trends`<br>`GET /api/v1/costs/dimensions` | Optional / Bearer JWT | **Live (PostgreSQL)** |
| 3 | **Budgets** | `/budgets` | `GET /api/v1/budgets`<br>`POST /api/v1/budgets`<br>`PATCH /api/v1/budgets/:id`<br>`DELETE /api/v1/budgets/:id` | Optional / Bearer JWT | **Live (PostgreSQL)** |
| 4 | **Anomalies** | `/anomalies` | `GET /api/v1/anomalies`<br>`POST /api/v1/anomalies/scan`<br>`PATCH /api/v1/anomalies/:id` | Optional / Bearer JWT | **Live (PostgreSQL)** |
| 5 | **Optimization** | `/optimization` | `GET /api/v1/recommendations` | Optional / Bearer JWT | **Live (PostgreSQL)** |
| 6 | **Reports** | `/reports` | *Missing dedicated `/api/v1/reports`*<br>(Can consume `/api/v1/overview` + `/api/v1/costs/trends`) | Optional / Bearer JWT | **Partial / Missing Dedicated Route** |
| 7 | **Integrations** | `/integrations` | `GET /api/v1/auth/me` (`cloudAccounts`)<br>*`providerRoutes.js` exists but is unmounted in `app.js`* | Bearer JWT | **Unmounted Stub** |
| 8 | **Notifications** | `/notifications` | *`notificationRoutes.js` exists as unmounted stub; no `notifications` table in DB* | N/A | **Missing / Unmounted Stub** |
| 9 | **Settings** | `/settings` | `GET /api/v1/auth/me`<br>*`settingRoutes.js` exists as unmounted stub* | Bearer JWT | **Partial / Unmounted Stub** |
| 10 | **Landing Page** | `/` | None (Static marketing & showcase page — unchanged) | Public | **Static (Unchanged)** |
| 11 | **Login** | `/login` | `POST /api/v1/auth/login` | Public | **Live (PostgreSQL + bcryptjs + JWT)** |
| 12 | **Sign Up** | `/signup` | `POST /api/v1/auth/register` | Public | **Live (PostgreSQL + bcryptjs + JWT)** |

---

## 2. Detailed Endpoint Specifications

### 2.1 Authentication (`/api/v1/auth`)
* **`POST /api/v1/auth/register`** (Public)
  * **Body:** `{ email, password, displayName }`
  * **Response (`201`):** `{ message, token, user: { id, email, displayName, role }, cloudAccounts }`
* **`POST /api/v1/auth/login`** (Public)
  * **Body:** `{ email, password }`
  * **Response (`200`):** `{ message, token, user: { id, email, displayName, role }, cloudAccounts }`
* **`GET /api/v1/auth/me`** (Bearer JWT required via `authenticateToken`)
  * **Response (`200`):** `{ user: { id, email, displayName, role, createdAt }, cloudAccounts }`
* **`POST /api/v1/auth/logout`** (Public)
  * **Response (`200`):** `{ message }`

### 2.2 Executive Overview (`/api/v1/overview`)
* **`GET /api/v1/overview`**
  * **Query Params:** `month` (`YYYY-MM`, defaults to latest month `2026-11`), `refresh` (`'true'` bypasses 30s TTL cache)
  * **Response (`200`):**
    ```json
    {
      "currency": "USD",
      "selectedMonth": "2026-11",
      "availableMonths": ["2026-11", "...", "2023-01"],
      "periodLabel": "November 2026",
      "totalSpend": 88335.93,
      "previousPeriodSpend": 90031.88,
      "percentageChange": -1.9,
      "monthlyBudget": 95000,
      "fundsRemaining": 6664.07,
      "budgetUtilization": 93,
      "activeServicesCount": 8,
      "activeAnomaliesCount": 13,
      "uninvestigatedAnomaliesCount": 13,
      "potentialSavings": 14133.75,
      "forecastEstimate": 91869.37,
      "topServices": [{ "service": "EBS", "spend": 42000, "percentage": 47.5, "color": "#0ea5e9" }],
      "serviceMonitors": [{ "service": "EBS", "spend": 42000, "percentage": 47.5, "recordCount": 1320, "status": "healthy" }],
      "dailyTrend": [{ "date": "Nov 01", "spend": 2910.4, "budgetDaily": 3167, "anomaly": false }],
      "account": { "accountId": "123456789012", "accountName": "AWS Demo Account", "isDemo": true },
      "isDemo": true,
      "demoBanner": "SYNTHETIC DEMO DATA – Illustrative AWS billing data, January 2023 – November 2026.",
      "lastCheckedAt": "2026-11-30T...",
      "meta": { "lifetimeSpend": 1798711.79, "totalRecords": 126548 }
    }
    ```
* **`POST /api/v1/overview/scan`**
  * Clears user overview cache and returns `{ status, scannedAt, servicesMonitored, recordsScanned, totalLifetimeSpend, activeAlerts }`.

### 2.3 Cost Explorer (`/api/v1/costs`)
* **`GET /api/v1/costs`**
  * **Query Params:** `from` (`YYYY-MM-DD`), `to` (exclusive `YYYY-MM-DD`), `service`, `region`, `environment`, `team`, `page` (default `1`), `limit` (default `50`, max `100`)
  * **Response (`200`):** `{ data: [...], pagination: { page, limit, total, totalPages }, summary: { totalAmount, currency } }`
  * **Frontend Integration Notes (`CostExplorerPage.jsx`):**
    * Filter dropdowns (`service`, `region`, `environment`, `team`) are populated dynamically from `GET /api/v1/costs/dimensions`.
    * Billing period selector (`selectedMonth`) is populated from `availableMonths` (`GET /api/v1/overview`) and converted to inclusive `from` / exclusive `to` date bounds (plus `"All Periods"`).
    * **Unsupported Backend Features (Documented):** `GET /api/v1/costs` does not support server-side text `search`, custom `sortBy`/`sortOrder`, or `groupBy` aggregation; the table search input and column sort headers operate only on the currently fetched server-paginated page, and `groupBy` was removed from active filter state. `GET /api/v1/costs/trends` filters by `from`, `to`, and `granularity` (and returns `byService`), but does not filter trends by `region`, `environment`, or `team`.
* **`GET /api/v1/costs/trends`**
  * **Query Params:** `from`, `to`, `granularity` (`monthly` | `daily`)
  * **Response (`200`):** `{ currency: "USD", granularity, trends: [{ period, total, byService }] }`
* **`GET /api/v1/costs/dimensions`**
  * **Response (`200`):** `{ services: [], regions: [], environments: [], teams: [] }`

### 2.4 Budgets (`/api/v1/budgets`)
* **`GET /api/v1/budgets`** -> `{ data: [{ id, name, category, scope, period, cap, amount, currentSpend, projectedSpend, utilization, unit, warningThreshold, criticalThreshold, status, lastUpdated }], month, summary: { totalBudget, totalSpend } }`
* **`POST /api/v1/budgets`** -> Body: `{ name, amount | cap, serviceScope, thresholdPercent }`
* **`PATCH /api/v1/budgets/:id`** -> Body: `{ name, amount | cap, thresholdPercent | warningThreshold }`
* **`DELETE /api/v1/budgets/:id`**
* **Frontend Integration Notes (`BudgetsPage.jsx`):**
  * Macro Overview Card displays backend `month` (`2026-11`), `summary.totalSpend` (`$88,335.93`), `summary.totalBudget` (`$143,000`), and overall budget (`serviceScope: null`) cap (`$95,000`), utilization (`93%`), and projected spend (`$91,869.37`) without client-side business math or hardcoded fallback values.
  * **Unsupported / Non-Persisted Fields (Documented):** The PostgreSQL `budgets` table does not store `category`, `criticalThreshold`, or `channel`; `budgetController.js` derives `category` from `serviceScope`, `criticalThreshold` from `warningThreshold`, and returns a static `channel` (`#cloud-alerts-prod`). Create/Edit modals map directly to the persisted fields (`name`, `amount`/`cap`, `serviceScope`, `thresholdPercent`/`warningThreshold`).

### 2.5 Anomalies (`/api/v1/anomalies`)
* **`GET /api/v1/anomalies`**
  * **Query Params:** `status`, `service`, `severity`, `refresh` (`'true'` runs resource-level 30-day detection)
  * **Response (`200`):** `{ data: [{ id, ruleId, title, service, resourceId, region, environment, detectedAt, usageDate, severity, status, baselineCost, observedCost, surgeAmount, rootCause, recommendation }], summary }`
* **`POST /api/v1/anomalies/scan`** -> Runs `detectAndPersistAnomalies(userId)` -> `{ status, scannedAt, scannedCandidates, insertedCount, skippedDuplicates }`
* **`PATCH /api/v1/anomalies/:id`** -> Body: `{ status }` (`uninvestigated` | `acknowledged` | `resolved` | `ignored`)

### 2.6 Optimization (`/api/v1/recommendations`)
* **`GET /api/v1/recommendations`**
  * **Query Params:** `category`, `impact`, `status`
  * **Response (`200`):** `{ data: [{ id, category, service, resourceId, resourceName, region, environment, title, description, currentCost, projectedCost, estimatedMonthlySavings, estimatedAnnualSavings, effort, impact, status, actionSteps }], summary }`
  * **Frontend Note (`OptimizationPage.jsx`):** Recommendations are computed dynamically from Neon `cost_records`; status transitions (`in-review`, `applied`, `dismissed`) are UI-local because the backend does not expose `PATCH /api/v1/recommendations/:id`.

### 2.7 Integrations (`/api/v1/providers`)
* **`GET /api/v1/providers`** -> Mounted in `app.js` with `optionalAuthenticateToken`; queries `cloud_accounts`, `billing_imports`, and `cost_records` counts from Neon PostgreSQL (`126,548` rows across 2 CSV imports). Clearly labels synthetic AWS dataset status.
* **`POST /api/v1/providers/aws/sync`** -> Returns synthetic dataset check confirmation (`isDemo: true`, no live AWS API call).

---

## 3. Documented Backend Boundaries & Remaining Gaps (Groups B, C, D)
1. **Reports (`/reports`):** Composed from live `/api/v1/overview`, `/api/v1/costs/dimensions`, and `/api/v1/costs` (for Team Allocation) with client-side CSV export; no dedicated `/api/v1/reports` endpoint exists.
2. **Notifications (`/notifications`):** Derived from live `/api/v1/anomalies`, `/api/v1/budgets`, and `/api/v1/providers` (`billing_imports`); read/dismiss state is stored in `localStorage` because no `notifications` table exists in Neon.
3. **Settings (`/settings`):** Profile and Organization are loaded read-only from `GET /api/v1/auth/me`; Preferences and Notification settings are stored in `localStorage` because no server-side settings persistence endpoint exists.
4. **Authentication & Protected Routes:** `ProtectedRoute` enforces JWT presence across all 9 dashboard routes (`/overview` through `/settings`), `AppSidebar` provides Sign Out (`/api/v1/auth/logout` + `clearAuthSession`), and `apiClient.js` dispatches `cloudlens:auth-expired` on HTTP `401`.

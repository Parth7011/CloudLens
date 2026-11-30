# Case Study File

**Course:** System Design (24CSE0318)  
**Project Title:** **CloudLens: Cloud Cost Intelligence & FinOps Platform**  
**Degree:** BACHELOR OF ENGINEERING *in* Computer Science and Engineering  

**Submitted By:**  
Parth Mittal (2410991564)  
Rutvi Juneja (2410991625)  
Sugandha Malik (2401991699)  
Mannat Dhiman (2410991403)  

**Submitted To:**  
Reshab Kumar  
Assistant Professor  
DCSE, CUIET  

**Institution:**  
CHITKARA UNIVERSITY, PUNJAB  
CHANDIGARH-PATIALA NATIONAL HIGHWAY  
RAJPURA (PATIALA) PUNJAB-140401 (INDIA)

---

## INDEX

| Sr. No. | Contents |
| :---: | :--- |
| 1. | Problem Statement |
| 2. | Goals / Objectives |
| 3. | Functional Requirements and Non-Functional Requirements : Scalability, Reliability, Availability, Performance, Security, Maintainability |
| 4. | High-Level Design: System Context Diagram including Major Components (API Gateway, Services, Databases, External Integrations, etc.) including the Data Flow Overview |
| 5. | Detailed/Low-Level Design: Component Design/Class Diagram, Data Flow - Sequence diagrams / Use Case Diagram |
| 6. | Database Design - ER Diagram or Schema |
| 7. | Network System Design : Horizontal vs Vertical Scaling, Replication Strategy, CDN / Cache Layers, Recovery & Backup Strategy, Security and Privacy: Authentication & Authorization, Encryption (at rest, in transit), Access Control policies, Audit & Monitoring |
| 8. | Conclusion and Future Improvements: Potential Bottlenecks |
| 9. | APPENDIX I: Optional API Design - Example REST/gRPC endpoints, inputs, outputs |
| 10. | APPENDIX II: Optional Monitoring Design Aspects - Logging Strategy, Alerting & Dashboards |

---

## 1. Problem Statement

Modern engineering organizations increasingly rely on cloud infrastructure providers such as Amazon Web Services (AWS) to run compute, storage, database, networking, and machine learning workloads. While cloud elasticity accelerates product delivery, pay-as-you-go billing introduces significant financial complexity. Organizations routinely generate tens of thousands of granular daily billing line items across multiple regions, teams, environments, and services. Without centralized visibility, engineering and finance teams struggle to answer fundamental operational questions: *Which service or team is driving a sudden cost surge? Are production databases or storage volumes exceeding monthly budgets? Where are unexpected spend anomalies occurring?*

Native cloud billing consoles are often fragmented, slow to aggregate multi-month historical trends, and difficult for cross-functional stakeholders (DevOps engineers, FinOps analysts, and CTOs) to interpret collaboratively. Furthermore, building a multi-tenant cloud cost analytics platform presents several core system design challenges:
1. **High-Volume Billing Ingestion:** Parsing and normalizing tens of thousands of CSV billing records without exhausting server memory or leaving partial, inconsistent data on failed imports.
2. **Low-Latency Analytical Aggregation:** Computing real-time KPIs, Month-over-Month (MoM) spend trends, service/region breakdowns, and budget utilization across large relational datasets.
3. **Strict Multi-Tenant Data Isolation:** Ensuring that every user's cloud accounts, billing imports, budgets, and cost records remain strictly isolated while supporting a realistic, transparent demo environment.
4. **Actionable Anomaly & Optimization Detection:** Identifying spend spikes and high-cost service drivers (such as EBS storage dominance or ML training bursts) without relying on speculative metrics.

The objective of **CloudLens** is to address these challenges by designing and implementing a secure, modular, and scalable Cloud Cost Intelligence & FinOps platform backed by a React + Vite SPA, a Node.js + Express modular monolith, and a hosted Neon PostgreSQL database.

---

## 2. Goals / Objectives

The primary goal of **CloudLens** is to design and develop a full-stack FinOps platform that ingests, normalizes, stores, and analyzes cloud billing telemetry, presenting actionable financial insights through an intuitive web dashboard.

### 2.1 Objectives

* **Enable Secure User Authentication & Multi-Tenancy:**  
  Implement user registration, login, and session management using `bcryptjs` password hashing and stateless JSON Web Tokens (JWT) with strict server-side `user_id` scoping.
* **Build a Resilient Streaming Billing Ingestion Pipeline:**  
  Design a memory-efficient, line-by-line streaming CSV parser and transactional batch importer capable of ingesting 66,427+ AWS billing records with SHA-256 file-level deduplication and deterministic row-level idempotency (`${fileHash}_${rowIndex}`).
* **Provide Executive Cost Visibility & Exploration:**  
  Deliver an interactive Executive Overview and Cost Explorer supporting filtering by service, region, environment, team, and exclusive-end-date ranges (`[from, to)`).
* **Support Proactive Budget Tracking & Alerting:**  
  Allow users to define monthly service-scoped or global spend budgets and compute live utilization percentages and threshold statuses (`healthy`, `warning`, `exceeded`) directly from PostgreSQL.
* **Automate Rule-Based Spend Anomaly Detection:**  
  Analyze historical spend patterns to surface sudden cost spikes (e.g., SageMaker GPU bursts, EBS IOPS surges) with root-cause descriptions and investigation status workflows (`new`, `investigating`, `resolved`, `ignored`).
* **Surface Data-Driven Optimization Insights:**  
  Provide realistic cost-saving recommendations grounded in observed service spend distribution (e.g., EBS `gp2` to `gp3` migration, EC2 Compute Savings Plans, SageMaker Spot Training).
* **Ensure Transparent Demo & Fail-Safe Architecture:**  
  Provide a dedicated, idempotently seeded demo account (`Alex Morgan`, `demo@cloudlens.local`) with explicit UI transparency banners and graceful offline fallback in the frontend repository layer.

---

## 3. Functional Requirements and Non-Functional Requirements

### 3.1 Functional Requirements

#### 3.1.1 User Management & Authentication
* Users must be able to register a new account (`POST /api/v1/auth/register`), log in (`POST /api/v1/auth/login`), log out (`POST /api/v1/auth/logout`), and retrieve their profile (`GET /api/v1/auth/me`).
* A dedicated demo user (`Alex Morgan`, `demo@cloudlens.local`) must be idempotently seeded with an associated `AWS Demo Account` (`123456789012`).

#### 3.1.2 Billing Data Ingestion & Normalization
* The backend must stream and parse synthetic AWS billing CSV files without buffering the entire file in memory.
* Duplicate file uploads for the same user must be detected and prevented using SHA-256 file hashes.
* Failed or interrupted imports must roll back `cost_records` cleanly while preserving the failed attempt status in `billing_imports`.

#### 3.1.3 Executive Overview & Cost Explorer
* Compute total current-month spend, previous-month spend, Month-over-Month percentage change, top 5 services, and daily spend trends (`GET /api/v1/overview`).
* Support paginated, multi-dimensional filtering of individual cost records by `service`, `region`, `environment`, `team`, and date range (`GET /api/v1/costs`), alongside monthly/daily time-series trends (`GET /api/v1/costs/trends`).

#### 3.1.4 Budgets, Anomalies & Optimization
* Support creating, reading, updating, and deleting spend budgets (`GET/POST /api/v1/budgets`, `GET/PATCH/DELETE /api/v1/budgets/:id`) with live spend utilization.
* List detected cost anomalies and allow updating their investigation status (`GET /api/v1/anomalies`, `PATCH /api/v1/anomalies/:id`).
* Generate optimization recommendations (`GET /api/v1/recommendations`) and executive/service/team reports.

#### 3.1.5 Multi-Page Frontend Dashboard
* Provide 12 integrated pages: Landing, Login, Sign Up, Overview, Cost Explorer, Budgets, Anomalies, Optimization, Reports, Integrations, Notifications, and Settings.

### 3.2 Non-Functional Requirements

#### 3.2.1 Performance
* Batch SQL inserts (1,000 rows per parameterized multi-value `INSERT`) must ingest 66,427 records into cloud-hosted Neon PostgreSQL efficiently within a single transaction.
* Analytical queries must leverage composite B-tree indexes on `(user_id, usage_date)`, `(user_id, service)`, `(user_id, region)`, and `(user_id, team)` to maintain sub-second API response times.

#### 3.2.2 Scalability
* The Express backend follows a stateless **Modular Monolith** architecture using JWT authentication, enabling horizontal replication behind a load balancer without sticky sessions.
* Neon PostgreSQL separates pooled application connections (`DATABASE_URL`, max 10 connections) from direct unpooled DDL/migration connections (`DIRECT_URL`).

#### 3.2.3 Availability
* Database health checks (`GET /api/v1/health` and `GET /api/v1/db-test`) expose real-time diagnostic status.
* The frontend `costRepository.js` implements graceful fallback to static fixtures if the backend API is temporarily unreachable.

#### 3.2.4 Reliability and Consistency
* All multi-row CSV imports execute inside ACID-compliant PostgreSQL transactions (`BEGIN` / `COMMIT` / `ROLLBACK`) so partial cost records are never committed on failure.
* Monetary values use exact fixed-point `NUMERIC(15, 4)` and `NUMERIC(15, 6)` columns to prevent floating-point rounding drift.

#### 3.2.5 Security
* Passwords are hashed using `bcryptjs` (salt rounds = 10); plaintext passwords and hashes are never logged or committed to Git.
* All Neon database connections enforce SSL/TLS (`sslmode=require`).
* Protected endpoints enforce JWT Bearer verification (`authenticateToken` middleware) and filter all SQL queries by `req.user.id` (`decoded.sub`).

#### 3.2.6 Maintainability
* Pure JavaScript (ES Modules) across both frontend (React + Vite) and backend (Node.js + Express) with zero TypeScript overhead.
* Clean separation of concerns across Routes, Controllers, Services, Middleware, Config, and Utilities, backed by automated `node:test` integration tests (13/13 passing).

---

## 4. High-Level Design

CloudLens follows a **3-Tier Modular Monolith Architecture**:
1. **Presentation Tier:** React 18 + Vite Single Page Application (12 pages) communicating via HTTPS/REST through a decoupled `costRepository.js` data access layer.
2. **Application Tier:** Node.js + Express REST API server (`/api/v1`) organized by business domain (`auth`, `billing`, `overview`, `costs`, `anomalies`, `budgets`, `recommendations`, `health`).
3. **Data Tier:** Hosted Neon PostgreSQL (`neondb`, PostgreSQL 18.7) storing normalized users, cloud accounts, import audit logs, 66,427+ cost records, budgets, anomalies, and sync history.

### 4.1 System Context
At the outermost level, CloudLens interacts with:
* **End Users (FinOps Analysts / Engineers / Demo Users):** Interact with the React + Vite web dashboard over HTTPS.
* **Neon PostgreSQL (Cloud Database):** Provides serverless, branched PostgreSQL storage over SSL-encrypted pooled and direct connections.
* **AWS Billing Data Source (Synthetic CSV Engine):** Supplies granular AWS Cost & Usage records (`cloud_cost_usage.csv`, 66,427 rows across Jan 2023 – Jun 2024) ingested into PostgreSQL.

### 4.2 Major Components
* **Frontend SPA & Repository (`frontend/src/`):** Manages UI state, routing (`react-router-dom`), SVG/chart visualizations, JWT storage (`localStorage`), and API communication (`costRepository.js`).
* **Express API Router & Middleware (`backend/src/app.js`, `middleware/`):** Handles CORS, JSON parsing, `X-Request-Id` correlation headers, JWT verification (`authMiddleware.js`), 404 handling (`notFoundHandler.js`), and centralized errors (`errorHandler.js`).
* **Auth Module (`modules/auth/`):** Handles registration, `bcryptjs` credential verification, and JWT issuance (`sub`, `email`, `role`).
* **Billing Ingestion Engine (`modules/billing/`):** Streams CSV files (`syntheticParser.js`), computes SHA-256 hashes, enforces idempotency, and runs transactional 1,000-row batch inserts (`billing.service.js`).
* **Analytics, Budgets & Optimization Modules (`overview`, `costs`, `anomalies`, `budgets`, `recommendations`):** Execute parameterized SQL aggregations scoped strictly to `req.user.id`.

### 4.3 Data Flow Overview
1. **Authentication Flow:** User submits credentials on `/login` -> `POST /api/v1/auth/login` -> `authController` verifies `bcryptjs` hash in Neon `users` table -> returns signed JWT -> frontend stores token in `localStorage`.
2. **Ingestion Flow (Offline/Admin Seeding):** `importFullDataset.js` invokes `seedDemoUser()` -> streams `cloud_cost_usage.csv` -> checks `billing_imports` SHA-256 hash -> inserts 67 batches of 1,000 rows into `cost_records` inside a transaction -> commits and records `sync_history`.
3. **Dashboard Telemetry Flow:** Authenticated user opens `/overview` or `/costs` -> frontend sends `GET /api/v1/overview` with `Authorization: Bearer <token>` -> `authenticateToken` sets `req.user.id` -> controller runs indexed SQL aggregations on `cost_records WHERE user_id = $1` -> returns JSON telemetry + `DEMO MODE` metadata.

---

## 5. Detailed / Low-Level Design

### 5.1 Data Flow Diagrams (DFD)
* **DFD Level 0:** Models CloudLens as a single system interacting with the **User** (sending login credentials, cost filter queries, budget definitions, and anomaly status updates; receiving JWT tokens, KPI summaries, charts, and reports) and **Neon PostgreSQL** (persisting and querying relational FinOps records).
* **DFD Level 1:** Decomposes the platform into five internal processes: (1) Authentication & User Service, (2) Streaming CSV Billing Importer, (3) Cost & Overview Analytics Engine, (4) Budget & Anomaly Manager, and (5) Optimization Advisor, all reading/writing to the Neon PostgreSQL tables.

### 5.2 Class / Component Design
* **`User`:** `id (UUID)`, `email`, `passwordHash`, `displayName`, `role` — methods: `register()`, `login()`, `getMe()`.
* **`CloudAccount`:** `id (UUID)`, `userId`, `accountId`, `accountName`, `provider`, `isDemo`, `connectionStatus`.
* **`BillingImporter` (`billing.service.js` & `syntheticParser.js`):** `calculateFileHash()`, `parseSyntheticCsv()`, `buildBatchInsertSql()`, `importBillingCsv()`.
* **`CostRecord`:** `id (UUID)`, `userId`, `cloudAccountId`, `usageDate`, `service`, `region`, `environment`, `team`, `unblendedCost`, `unitCost`.
* **`Budget` & `Anomaly`:** Manage spend thresholds (`getBudgets()`, `createBudget()`, `updateBudget()`, `deleteBudget()`) and spend spike detection (`getAnomalies()`, `updateAnomalyStatus()`).

### 5.3 Activity & Sequence Workflows
* **Activity Flow:** Launch App -> Select Login / Sign Up -> Validate Input -> Authenticate via JWT -> Route to Overview (`/overview`) -> Explore Costs / Budgets / Anomalies / Optimization -> Logout.
* **Sequence Flow (Overview & Cost Query):** User -> React `OverviewPage` -> `costRepository.getOverviewSummary()` -> `GET /api/v1/overview` (Bearer JWT) -> `authenticateToken` -> `overviewController` -> `db.query()` (Neon Pool) -> JSON KPI Response -> Render `KPISummaryGrid` & `SpendTrendChart`.

---

## 6. Database Design

CloudLens uses a normalized relational schema on **Neon PostgreSQL** (`neondb`) managed via versioned SQL migrations (`001_initial_schema.sql` and `002_schema_simplification.sql`) tracked in `_schema_migrations`.

### 6.1 Entity Relationships
* **`users` (1) $\rightarrow$ (N) `cloud_accounts`:** Each user owns one or more cloud accounts (`uq_user_account` on `user_id, account_id`).
* **`users` (1) $\rightarrow$ (N) `billing_imports`:** Tracks every CSV import with SHA-256 deduplication (`uq_user_file_hash` on `user_id, file_hash`).
* **`cloud_accounts` (1) $\rightarrow$ (N) `cost_records` & `billing_imports` (1) $\rightarrow$ (N) `cost_records`:** Stores normalized daily line items with `uq_user_idempotency(user_id, idempotency_key)`.
* **`users` (1) $\rightarrow$ (N) `budgets`, `anomalies`, `sync_history`:** Strict cascading user isolation (`ON DELETE CASCADE`).

### 6.2 Core Relational Tables
1. **`users`:** `id (PK, UUID)`, `email (UNIQUE)`, `password_hash`, `display_name`, `role`, `created_at`, `updated_at`.
2. **`cloud_accounts`:** `id (PK, UUID)`, `user_id (FK, NOT NULL)`, `account_id`, `account_name`, `provider`, `is_demo`, `connection_status`.
3. **`billing_imports`:** `id (PK, UUID)`, `user_id (FK, NOT NULL)`, `cloud_account_id (FK)`, `file_name`, `file_hash`, `file_size_bytes`, `record_count`, `status`, `start_date`, `end_date`, `total_cost NUMERIC(15,4)`, `is_demo`, `error_message`.
4. **`cost_records`:** `id (PK, UUID)`, `user_id (FK, NOT NULL)`, `cloud_account_id (FK, NOT NULL)`, `import_id (FK)`, `provider`, `usage_date`, `service`, `region`, `environment`, `team`, `resource_id`, `instance_type`, `account_id`, `unblended_cost NUMERIC(15,4)`, `unit_cost NUMERIC(15,6)`, `currency`, `usage_quantity NUMERIC(15,4)`, `usage_unit`, `idempotency_key`, `is_demo`.
5. **`budgets`:** `id (PK, UUID)`, `user_id (FK, NOT NULL)`, `cloud_account_id (FK)`, `name`, `amount NUMERIC(15,2)`, `currency`, `period`, `service_scope`, `threshold_percent`, `is_active`.
6. **`anomalies`:** `id (PK, UUID)`, `user_id (FK, NOT NULL)`, `cloud_account_id (FK)`, `service`, `region`, `usage_date`, `expected_cost`, `actual_cost`, `impact_amount`, `percentage_increase`, `detection_rule`, `root_cause`, `status`.
7. **`sync_history`:** `id (PK, UUID)`, `user_id (FK, NOT NULL)`, `cloud_account_id (FK, NOT NULL)`, `sync_type`, `status`, `records_processed`, `message`, `started_at`, `completed_at`.

---

## 7. Network System Design

### 7.1 Horizontal vs Vertical Scaling
* **Application Tier (Horizontal Scaling):** Because Express APIs use stateless JWT tokens (`Authorization: Bearer <token>`), multiple backend instances can be scaled horizontally behind a reverse proxy/load balancer without shared session memory.
* **Database Tier (Serverless Autoscaling + Connection Pooling):** Neon PostgreSQL separates compute and storage, supporting serverless autoscaling while PgBouncer-backed pooled connections (`DATABASE_URL`) prevent connection exhaustion under concurrent API load.

### 7.2 Replication Strategy
* **Neon Storage-Compute Separation:** Neon maintains durable, multi-AZ page storage decoupled from stateless Postgres compute nodes, enabling rapid compute failover and read-replica scaling for heavy analytical queries.

### 7.3 CDN / Cache Layers
* **Static SPA Delivery:** The Vite production bundle (`dist/assets/*.js`, `*.css`, `519.80 kB` JS / `131.82 kB` gzipped) is designed to be served via edge CDN (e.g., Vercel/Netlify) with immutable asset hashing.
* **Client Resilience Layer:** `costRepository.js` and `localStorage` cache auth state and provide graceful fallback if network connectivity drops.

### 7.4 Recovery & Backup Strategy
* **Neon Branching & PITR:** Neon supports instant copy-on-write branching and Point-in-Time Recovery (PITR) for database restoration.
* **Transactional Import Recovery:** Failed CSV imports execute `ROLLBACK` on `cost_records` and mark `billing_imports.status = 'failed'`, allowing clean retries after deleting stale partial rows.

### 7.5 Security and Privacy
* **Authentication & Authorization:** JWT tokens signed with `HS256` (`JWT_SECRET`) carrying `{ sub, email, role }`. `authenticateToken` middleware validates every protected route.
* **Encryption:** HTTPS/TLS in transit for client-server traffic; mandatory SSL (`sslmode=require`) for Node.js-to-Neon PostgreSQL connections; server-side storage encryption at rest on Neon; `bcryptjs` salted hashing for passwords.
* **Access Control Policies:** Strict tenant isolation — every SQL `SELECT`, `UPDATE`, and `DELETE` scopes by `user_id = req.user.id`. Environment secrets (`.env`, `.env.local`) are excluded from Git via `.gitignore`.
* **Audit & Monitoring:** Every request receives a unique `X-Request-Id` header; `billing_imports` and `sync_history` maintain permanent audit trails of all data ingestion runs.

---

## 8. Conclusion and Future Improvements

**CloudLens** delivers a complete, production-ready FinOps platform integrating a 12-page React + Vite frontend, a modular Express backend, and a hosted Neon PostgreSQL database populated with 66,427 normalized AWS billing records (`$926,159.01 USD`). Through streaming batch ingestion, deterministic idempotency, JWT-based user isolation, and real-time SQL aggregations, the platform enables engineering and finance teams to track cloud spend, enforce budgets, detect anomalies, and uncover optimization opportunities.

### 8.1 Future Improvements
* **Live Cloud Provider Connectors:** Integrate live AWS Cost Explorer APIs, Azure Cost Management, and GCP BigQuery billing exports alongside the CSV ingestion engine.
* **Automated Scheduled Syncs & Webhooks:** Add background cron jobs for daily billing synchronization and Slack/Email budget breach alerts.
* **Redis Caching Layer:** Cache expensive multi-month time-series aggregations (`GET /api/v1/costs/trends`) to reduce database load under high concurrency.
* **Role-Based Access Control (RBAC) & Organizations:** Expand single-user isolation into multi-user organization workspaces (`admin`, `finance`, `viewer` roles).

### 8.2 Potential Bottlenecks
* **Full-Table Aggregations on Very Large Tenants:** As `cost_records` grows to tens of millions of rows per tenant, daily/monthly summary queries may benefit from PostgreSQL materialized views or monthly rollup tables.
* **Network Latency on Large CSV Uploads:** Cross-region SSL batch inserts (67 round-trips for 66,427 rows took ~75s from local dev to `ap-southeast-2`); using PostgreSQL `COPY` streams or co-located backend compute reduces ingestion time to a few seconds.
* **Single-Node Express Event Loop:** Heavy synchronous CSV parsing or large JSON export serialization could block the event loop if not kept strictly streaming.

---

## 9. APPENDIX I: API Design — REST Endpoints, Inputs, and Outputs

All endpoints are prefixed with `/api/v1` and return standard JSON payloads with `X-Request-Id` headers and structured error envelopes (`{ error: { code, message, requestId } }`).

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/health` | Public | Service & Neon PostgreSQL health diagnostics |
| `GET` | `/api/v1/db-test` | Public | Database connectivity verification |
| `POST` | `/api/v1/auth/register` | Public | Register user, create primary account, issue JWT |
| `POST` | `/api/v1/auth/login` | Public | Verify `bcryptjs` credentials and issue JWT (`sub`) |
| `GET` | `/api/v1/auth/me` | Bearer JWT | Fetch authenticated user profile & cloud accounts |
| `GET` | `/api/v1/overview` | Bearer JWT | Current/prior month spend, MoM %, top 5 services, daily trend |
| `GET` | `/api/v1/costs` | Bearer JWT | Paginated cost records filtered by service, region, env, team, dates |
| `GET` | `/api/v1/costs/trends` | Bearer JWT | Daily or monthly time-series cost aggregation |
| `GET` | `/api/v1/costs/dimensions` | Bearer JWT | Distinct services, regions, environments, teams |
| `GET` | `/api/v1/budgets` | Bearer JWT | List user budgets with live spend utilization |
| `POST/PATCH/DELETE` | `/api/v1/budgets/:id` | Bearer JWT | Create, update, or delete user budgets |
| `GET / PATCH` | `/api/v1/anomalies` | Bearer JWT | List detected spend spikes & update investigation status |
| `GET` | `/api/v1/recommendations` | Bearer JWT | Dataset-backed cost optimization recommendations |

### Example Request & Response (`GET /api/v1/overview`)
* **Input:** `Authorization: Bearer <JWT>`
* **Output (`200 OK`):**
```json
{
  "currency": "USD",
  "periodLabel": "June 2024",
  "totalSpend": 51420.85,
  "previousPeriodSpend": 49810.20,
  "percentageChange": 3.2,
  "monthlyBudget": 60000.00,
  "budgetUtilization": 85.7,
  "isDemo": true,
  "demoBanner": "DEMO DATA — Synthetic AWS billing dataset, January 2023 to June 2024.",
  "meta": {
    "lifetimeSpend": 926159.01,
    "totalRecords": 66427
  }
}
```

---

## 10. APPENDIX II: Monitoring Design Aspects — Logging Strategy, Alerting & Dashboards

### 10.1 Logging Strategy
* **Request Correlation:** Every incoming HTTP request is tagged with a unique `X-Request-Id` (`req_<timestamp>_<random>`) in Express middleware for end-to-end log tracing.
* **Centralized Error Logging:** `errorHandler.js` captures unhandled exceptions and operational `AppError` instances, returning safe client messages while logging stack traces server-side.
* **Ingestion Audit Logs:** `billing_imports` and `sync_history` record file hashes, record counts, date ranges, `processing`/`completed`/`failed` statuses, and failure messages.
* **Secret Hygiene:** Passwords, password hashes, JWT secrets, and Neon connection strings are strictly excluded from all application logs.

### 10.2 Alerting & Health Checks
* **Liveness & DB Probes:** `GET /api/v1/health` and `GET /api/v1/db-test` verify live Neon PostgreSQL connectivity (`SELECT NOW(), current_database(), version()`), returning `503` if unconfigured or `500` on connection failure.
* **Budget & Anomaly Alerts:** Budgets transition from `healthy` $\rightarrow$ `warning` (at `threshold_percent`, default 80%) $\rightarrow$ `exceeded` ($\ge 100\%$); anomalies flag daily spend surges (`spend > dailyBudget * 1.35`).

### 10.3 Dashboards
* **Executive Overview (`/overview`):** KPI summary cards, 30-day SVG spend trend chart with anomaly markers, top 5 services breakdown, and demo transparency banner.
* **Neon Console & Monitoring:** Query latency, active pooled connections, and storage metrics monitored via the Neon Console (`aws-ap-southeast-2`).

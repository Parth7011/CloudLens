# CloudLens Backend

Modular monolith REST API backend for CloudLens cloud cost intelligence and FinOps platform.

Built with **Node.js + Express** and prepared for **MySQL 8.0+** relational storage according to the project specifications in `docs/AGENTS.md`, `docs/LLD.md`, and `docs/API_SPEC.md`.

---

## Architecture Overview

```text
backend/
├── sql/
│   └── schema.sql              # MySQL DDL relational schema and indexes
├── src/
│   ├── app.js                  # Express application setup & middleware
│   ├── server.js               # Server entry point & graceful shutdown
│   ├── config/
│   │   └── env.js              # Environment variable loading & validation
│   ├── middleware/
│   │   ├── errorHandler.js     # Standardized error responses (API_SPEC.md)
│   │   └── notFoundHandler.js  # 404 response envelope
│   ├── modules/                # Business domain modules
│   │   ├── health/             # System health & DB connectivity
│   │   ├── auth/               # User authentication & session info
│   │   ├── overview/           # Dashboard KPIs, trends, service splits
│   │   ├── costs/              # Cost Explorer records, trends, filters
│   │   ├── budgets/            # Budget management & thresholds
│   │   ├── anomalies/          # Rule-based cost anomaly triage
│   │   ├── recommendations/    # FinOps optimization suggestions
│   │   ├── providers/          # Cloud provider connections & sync
│   │   ├── notifications/      # Real-time FinOps alerts
│   │   └── settings/           # User & organization preferences
│   └── shared/
│       ├── database/
│       │   └── db.js           # MySQL connection pool helper (mysql2)
│       ├── errors/
│       │   └── AppError.js     # Operational error class
│       └── validation/
│           └── validator.js    # Query & date range validation
├── tests/
│   └── health.test.js          # API route automated integration tests
├── .env.example                # Example environment variables
└── package.json
```

---

## Getting Started

### 1. Prerequisites
- **Node.js** v20+ or v22+
- **MySQL** 8.0+ (optional for initial mock baseline API endpoints; required for persisted data)

### 2. Install Dependencies
```bash
cd backend
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Update database connection credentials and port settings as needed.

### 4. Database Setup (Optional / When MySQL is Running)
Import the schema into your local MySQL server:
```bash
mysql -u root -p < sql/schema.sql
```

### 5. Run the Server
- **Development (with hot-reload):**
  ```bash
  npm run dev
  ```
- **Production mode:**
  ```bash
  npm start
  ```
- The backend defaults to `http://localhost:5000`.
- Health check: `http://localhost:5000/api/v1/health`

### 6. Run Automated Tests
```bash
npm test
```

---

## API Versioning & Endpoints

All endpoints are versioned with the `/api/v1` prefix:

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/health` | Health & DB connection status |
| `POST` | `/api/v1/auth/login` | User authentication |
| `GET` | `/api/v1/auth/me` | Current authenticated user |
| `GET` | `/api/v1/overview` | Dashboard summary KPIs and trends |
| `GET` | `/api/v1/costs` | Filterable, paginated cost records |
| `GET` | `/api/v1/costs/trends` | Time-series spend trajectory |
| `GET` | `/api/v1/costs/breakdown` | Spend breakdown by service/region |
| `GET` | `/api/v1/budgets` | Active guardrails & budget limits |
| `POST` | `/api/v1/budgets` | Create a new budget |
| `GET` | `/api/v1/anomalies` | Detected cost anomalies feed |
| `PATCH` | `/api/v1/anomalies/:id` | Update anomaly triage status |
| `GET` | `/api/v1/recommendations` | Cost optimization recommendations |
| `GET` | `/api/v1/providers` | Provider status (AWS) |
| `GET` | `/api/v1/notifications` | FinOps notification alerts |
| `GET` | `/api/v1/settings` | Platform preferences |

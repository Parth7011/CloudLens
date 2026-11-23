# CloudLens Testing & Verification Guide

This guide provides end-to-end instructions for running, testing, and verifying the **CloudLens** Cloud Cost Intelligence platform, including the dedicated demo user, database migrations, synthetic AWS dataset ingestion, JWT authentication, and user-level data isolation.

---

## 1. System Overview & Tech Stack

* **Frontend:** React 18 + Vite (located in `frontend/`), 12 pages with interactive FinOps dashboards and responsive UI.
* **Backend:** Node.js + Express (ES Modules, located in `backend/`), modular monolith architecture under `/api/v1`.
* **Database:** Hosted **Neon PostgreSQL** with connection pooling (`pg` driver with SSL).
* **Dataset:** 66,427 synthetic AWS billing records spanning 18 calendar months (January 2023 to June 2024), totaling **\$926,159.01 USD** across 8 AWS services.

---

## 2. Environment Configuration

### Local Configuration (`backend/.env`)
Ensure your `backend/.env` file exists with your Neon PostgreSQL connection strings and demo credentials:

```env
# Server
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# Neon PostgreSQL Connection Strings
DATABASE_URL=postgresql://[user]:[password]@[ep-pooler.region.neon.tech]/neondb?sslmode=require
DIRECT_URL=postgresql://[user]:[password]@[ep.region.neon.tech]/neondb?sslmode=require

# Authentication
JWT_SECRET=super_secret_jwt_signing_key_replace_with_a_secure_random_string
JWT_EXPIRES_IN=7d

# Dedicated Demo User
DEMO_USER_NAME=Alex Morgan
DEMO_USER_EMAIL=demo@cloudlens.local
DEMO_USER_PASSWORD=DemoCloudLens#2026!
```

> **Security Note:** `backend/.env` and `.env.local` are strictly ignored by `.gitignore` and must never be committed to source control.

### Setting `DEMO_USER_PASSWORD` in Production
When deploying to cloud platforms (such as Render, Railway, AWS ECS, or Docker):
1. Navigate to your cloud hosting dashboard -> **Environment Variables**.
2. Add the key: `DEMO_USER_PASSWORD`
3. Set a strong password (e.g. `DemoCloudLens#2026!` or your preferred secret).
4. Also add:
   * `DATABASE_URL`: Your pooled Neon PostgreSQL connection string.
   * `DIRECT_URL`: Your unpooled Neon PostgreSQL direct connection string.
   * `JWT_SECRET`: A secure 64-character random string.
   * `CLIENT_URL`: The production URL of your hosted frontend.

---

## 3. Database Migration & Data Ingestion

The repository includes automated scripts to set up the database and ingest the dataset.

### Step 1: Run Migrations
Applies Migration 001 (initial schema) and Migration 002 (dataset dimensions & demo flags) to Neon PostgreSQL:
```bash
cd backend
node database/migrate.js
```
*Expected Output:*
```
[CloudLens Migrations] Discovered 2 migration file(s)
[CloudLens Migrations] Already applied: 001_initial_schema.sql
[CloudLens Migrations] Applying: 002_schema_simplification.sql...
[CloudLens Migrations] All migrations completed successfully.
```

### Step 2: Seed Demo User & Ingest Dataset
Seeds the dedicated demo user `Alex Morgan` (`demo@cloudlens.local`) and streams all 66,427 rows into Neon:
```bash
node scripts/importFullDataset.js
```
*Expected Output:*
```
[Seed Demo User] Successfully created demo user: demo@cloudlens.local
[Seed Demo Account] Successfully created demo account: AWS Demo Account (123456789012)
[Step 2/3] Streaming & Ingesting synthetic billing CSV...
[Step 3/3] Ingestion complete:
{
  "recordCount": 66427,
  "totalCost": 926159.0133,
  "startDate": "2023-01-01",
  "endDate": "2024-06-30"
}
```

---

## 4. Running the Automated Test Suite

Run the full end-to-end integration test suite verifying health endpoints, JWT auth, and PostgreSQL analytics APIs:
```bash
# From repository root:
npm test

# Or from backend/:
cd backend
npm test
```
*Expected Output: 13/13 passing tests:*
```
✔ POST /api/v1/auth/login logs in demo user and returns JWT
✔ GET /api/v1/auth/me verifies Bearer token and returns profile
✔ GET /api/v1/overview returns live KPIs from 66,427 rows in Neon
✔ GET /api/v1/costs returns paginated records with filters
✔ GET /api/v1/costs/trends returns time-series trends
✔ GET /api/v1/anomalies returns detected spend spikes
✔ GET /api/v1/budgets returns budgets with live utilization
✔ GET /api/v1/recommendations returns dataset optimization insights
✔ GET / returns operational message
✔ GET /api/v1/health returns health status
✔ GET /api/v1/db-test returns structured database connection status
✔ GET /unknown-route returns standard 404 envelope
```

---

## 5. Starting the Application Locally

In two separate terminal windows:

### Terminal 1: Backend Server
```bash
cd backend
npm start
```
*Server starts on `http://localhost:5000`.*

### Terminal 2: Frontend Vite Development Server
```bash
cd frontend
npm run dev
```
*Vite serves frontend on `http://localhost:5173`.*

---

## 6. How to Test the Demo User Experience

### 1. Log In as the Demo User
1. Open your browser and navigate to `http://localhost:5173/login`.
2. Click the quick-fill button:  
   **"👤 Demo Account: Alex Morgan (Click to autofill)"**  
   *(or manually type `demo@cloudlens.local` and `DemoCloudLens#2026!`)*.
3. Click **Sign In**.
4. You will be redirected to the **Executive Overview Dashboard** (`/overview`).

### 2. Verify the Overview Dashboard
* **Transparency Banner:** Notice the blue banner at the top of the canvas:  
  `DEMO MODE — DEMO DATA — Synthetic AWS billing dataset, January 2023 to June 2024. Connected: Alex Morgan (AWS Demo Account - 123456789012)`
* **Total Spend:** Displays live MTD and historical spend calculated directly from PostgreSQL.
* **Top Services Breakdown:** Displays EBS (42%), EC2 (20%), SageMaker (12%), S3 (10%), CloudFront (7%), RDS (5%), Redshift (4%).
* **Spend Trend Chart:** Displays daily spend with automated anomaly spike indicators.

### 3. Verify the Other Dashboard Pages
* **Cost Explorer (`/costs`):**
  * Filter by **Service** (e.g. `EC2`, `EBS`, `S3`, `SageMaker`).
  * Filter by **Region** (`us-west-2`, `ap-south-1`, `us-east-1`, `eu-west-1`).
  * Filter by **Environment** (`production`, `staging`, `dev`).
  * Verify pagination and table sorting.
* **Anomalies (`/anomalies`):**
  * View detected spend spikes (such as SageMaker ML training bursts or EBS provisioned IOPS spikes).
  * Change status from `new` to `investigating` or `resolved`.
* **Budgets (`/budgets`):**
  * View monthly spend pacing against the $60,000 monthly limit.
* **Optimization (`/optimization`):**
  * View recommendations based on actual dataset usage:
    1. *Migrate EBS gp2 to gp3* (estimated savings: \$3,200/mo).
    2. *1-Year Compute Savings Plan for EC2* (estimated savings: \$2,850/mo).
    3. *Spot Training for SageMaker* (estimated savings: \$1,450/mo).
    4. *Redshift Reserved Nodes* (estimated savings: \$920/mo).
* **Integrations (`/integrations`):**
  * Shows connected `AWS Demo Account` with 66,427 ingested records.

---

## 7. How to Test User-Level Data Isolation (Multi-Tenancy)

To verify that one user cannot see another user's billing records:
1. Open an incognito browser window and navigate to `http://localhost:5173/signup`.
2. Register a new test account:
   * **Full Name:** Jane Doe
   * **Email:** `jane@example.com`
   * **Password:** `TestPassword#123`
3. Click **Create Free Account**.
4. Jane is logged in with her own JWT and redirected to `/overview`.
5. Notice that Jane's dashboard is scoped to her account ID with zero billing records (strict `WHERE user_id = $1` isolation), and she does not see Alex Morgan's demo data.
6. Log back in as `demo@cloudlens.local` to confirm Alex Morgan's data remains untouched.

---

## 8. Direct API Testing via cURL

You can also test the backend REST APIs directly via cURL:

### 1. Health & Database Diagnostic
```bash
curl -s http://localhost:5000/api/v1/health | jq .
curl -s http://localhost:5000/api/v1/db-test | jq .
```

### 2. Login to Obtain JWT
```bash
TOKEN=$(curl -s -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@cloudlens.local","password":"DemoCloudLens#2026!"}' \
  | jq -r .token)

echo "JWT: $TOKEN"
```

### 3. Query Overview Telemetry
```bash
curl -s http://localhost:5000/api/v1/overview \
  -H "Authorization: Bearer $TOKEN" | jq .
```

### 4. Query Cost Records with Filters
```bash
curl -s "http://localhost:5000/api/v1/costs?service=EC2&limit=5" \
  -H "Authorization: Bearer $TOKEN" | jq .
```

### 5. Query Monthly Spend Trends
```bash
curl -s "http://localhost:5000/api/v1/costs/trends?granularity=monthly" \
  -H "Authorization: Bearer $TOKEN" | jq .
```

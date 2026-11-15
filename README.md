# CloudLens — Cloud Cost Intelligence & FinOps Platform

CloudLens is an enterprise cloud cost intelligence and FinOps platform designed to provide multi-account AWS spend visibility, detect anomalous spending in real time, enforce budget ceilings, and surface optimization opportunities.

---

## Repository Structure

```text
CloudLens/
├── docs/                   # Architectural & planning specifications
│   ├── AGENTS.md           # Antigravity project rules & guidelines
│   ├── API_SPEC.md         # REST API v1 contracts & endpoints
│   ├── DATA_MODEL.md       # Relational schema specification
│   ├── HLD.md              # High-Level Architecture & component design
│   ├── IMPLEMENTATION_PLAN.md # Phases & ownership breakdown
│   ├── LLD.md              # Low-Level Design & folder patterns
│   ├── PRD.md              # Product Requirements Document
│   ├── PROJECT_LOG.md      # Progress log & historical record
│   └── TECH_STACK.md       # Chosen technologies & dependencies
├── frontend/               # React + Vite Client Application
│   ├── src/                # UI components, pages, repository services, mocks
│   ├── index.html          # HTML entry point
│   ├── vite.config.js      # Vite build & dev config
│   ├── package.json        # Frontend dependencies (React 19, Tailwind, Lucide)
│   └── README.md           # Frontend guide & scripts
├── backend/                # Node.js + Express Modular Monolith REST API
│   ├── sql/
│   │   └── schema.sql      # MySQL 8.0+ relational schema & indexes
│   ├── src/                # Express app, server, domain modules, shared utils
│   ├── tests/              # Automated route & health check tests
│   ├── package.json        # Backend dependencies (Express, CORS, MySQL2, Dotenv)
│   ├── .env.example        # Environment variables template
│   └── README.md           # Backend guide, configuration & API specs
├── .gitignore              # Repository-wide ignore rules
└── README.md               # Monorepo overview
```

---

## Quick Start

### 1. Frontend Setup (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Accessible at: `http://localhost:5173`

### 2. Backend Setup (Node.js + Express)
```bash
cd backend
npm install
npm run dev
```
Accessible at: `http://localhost:5000`  
Health check endpoint: `http://localhost:5000/api/v1/health`

### 3. Run Backend Tests
```bash
cd backend
npm test
```

---

## Architecture Principles
- **JavaScript Only**: Plain JavaScript and JSX across both frontend and backend (no TypeScript).
- **Modular Monolith**: One deployable Express backend with domain-driven modular organization.
- **API Versioning**: Standard `/api/v1` route prefix and consistent JSON error envelopes.
- **Relational Storage**: MySQL 8.0+ schema with parameterized queries via `mysql2`.
- **Deterministic Analytics**: Rules-based cost anomaly detection and budget utilization calculations.

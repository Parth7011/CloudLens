# Project Progress Log
**Project:** CloudLens (Cloud Cost Intelligence & FinOps Platform)  
**Purpose:** Persistent record of progress for both pairs and Antigravity.  
**Rule:** Update this file after every meaningful work session. Never fabricate progress or delete historical entries.

## Current status
- **Phase:** Full V1 Integration Completed (Groups A, B, C, and D) — All 12 frontend routes wired, built, and verified against live Neon PostgreSQL APIs
- **Frontend:** Located in `frontend/` (React 19 + Vite + JavaScript, 12 routes). All authenticated routes (`/overview`, `/costs`, `/budgets`, `/anomalies`, `/optimization`, `/reports`, `/integrations`, `/notifications`, `/settings`) are wrapped in `ProtectedRoute` and communicate through centralized `apiClient.js`, domain API modules (`frontend/src/services/api/*`), and `costRepository.js`. Production build passes (`npm --prefix frontend run build`).
- **Backend:** Located in `backend/` (Node.js + Express modular monolith, ES Modules, `pg` driver with SSL for Neon, running on `PORT=5001` via `backend/.env`; Vite dev server on `5173` proxies `/api` to `http://127.0.0.1:5001`).
- **Database:** Hosted PostgreSQL on Neon (`long-water-00948358`, branch `production`, `neondb`); `126,548` records in `cost_records` for demo user `Alex Morgan` (`demo@cloudlens.local`) and `AWS Demo Account` (`123456789012`): `66,427` rows (Jan 2023 – Jun 2024, `$926,159.01`) + `60,121` rows (Jan – Nov 2026, `$872,552.78`), total `$1,798,711.79`.
- **Integration Status Across All 12 Pages:**
  - **Public (3):** Landing Page (`/`, untouched), Login (`/login`), Sign Up (`/signup`) — wired to `authApi.js` with post-login redirect.
  - **Group A (3):** Executive Overview (`/overview`), Cost Explorer (`/costs`), Budgets (`/budgets`) — live PostgreSQL APIs, no mock fallbacks.
  - **Group B (3):** Anomalies (`/anomalies` + `POST /anomalies/scan`), Optimization (`/optimization` via `/recommendations`), Reports (`/reports` composed from `/overview` + `/costs/dimensions` + `/costs` with CSV export).
  - **Group C (3):** Integrations (`/integrations` wired to `/api/v1/providers` reading `cloud_accounts` & `billing_imports`), Notifications (`/notifications` derived from live anomalies, budgets, and imports with `localStorage` read/dismiss), Settings (`/settings` reading `/api/v1/auth/me` with `localStorage` preferences).
- **AI:** Explicitly deferred.

## Current decisions
- Use React + Vite + JavaScript/JSX for frontend; plain JavaScript (ES Modules) for backend. No TypeScript.
- Database: Hosted PostgreSQL on Neon using `pg` connection pool with SSL (`rejectUnauthorized: false`). Pooled connection string (`DATABASE_URL`) for runtime queries, unpooled direct connection (`DIRECT_URL` / `DATABASE_URL_UNPOOLED`) for DDL migrations. (Replaced earlier MySQL 8.0 / `mysql2` plan in Session 18.)
- Credentials and environment variables kept in `.env.local` and `backend/.env` (strictly ignored by Git; `.env.example` provided). `backend/.env` sets `PORT=5001` to avoid macOS AirPlay Receiver (`ControlCenter`) on port `5000`.
- Modular monolith architecture for Express backend: routes, controllers, services, repositories.
- Strict user-level data isolation via `user_id` foreign keys and parameterized SQL across all database queries.
- Frontend pages must not perform client-side business calculations; all aggregations, utilization percentages, and totals come from backend responses.

## Current blockers / open decisions
- **Browser Automation Unavailable in Environment:** Chrome remote debugging (`DevToolsActivePort`) and Playwright/Puppeteer binaries are not active in this environment; manual browser verification in Chrome/Safari at `http://localhost:5173` is required for visual/console confirmation.
- **Group C Backend Stubs:** `providerRoutes.js`, `notificationRoutes.js`, and `settingRoutes.js` remain unmounted mock stubs pending Group C work.

## Next actions
1. Perform manual browser verification across all 12 routes at `http://localhost:5173` (Chrome DevTools Console & Network inspection, interactive CRUD, and responsive layout check).
2. Optional future enhancements: add server-side persistence endpoints for user settings, notifications, and recommendation status if required beyond V1.

## Session history

### 2026-10-25 — Initial documentation baseline prepared
- **Scope:** PRD, stack, HLD, LLD, data model, API specification, implementation/pair handover, Antigravity rules and progress log.
- **Files:** See `docs/` and this file.
- **Completed:** Drafted scope for 12 primary pages and assigned page ownership to Pair 1 and Pair 2.
- **Tests:** No application tests run; no application code has been generated as part of this documentation package.
- **Open:** Team review and design direction.
- **Next:** Approve docs; then build the shared frontend foundation before parallel feature implementation.

### 2026-10-25 (Session 2) — Immersive 3D Landing Page Implemented
- **Scope:** Pair 1 Scope: Page 1 (Landing Page) + Project Scaffolding & Routing Baseline.
- **Visual Reference Inspected:** Live inspection of `https://www.finout.io/` via web reading tools. Incorporated Finout's 4-layer FinOps structure, social proof with interactive popovers, dimensional UI cards, and clean typography hierarchy.
- **Files Created/Modified:**
  - `package.json`, `vite.config.js`, `index.html`
  - `src/main.jsx`, `src/app/App.jsx`, `src/app/router.jsx`
  - `src/styles/index.css`
  - `src/utils/currency.js`, `src/utils/calculations.js`
  - `src/mocks/costData.js`, `src/services/data/costRepository.js`
  - `src/components/feedback/PagePlaceholder.jsx`
  - `src/features/landing/LandingPage.jsx`
  - `src/features/landing/components/Navbar.jsx`
  - `src/features/landing/components/CloudHero3D.jsx`
  - `src/features/landing/components/HeroSection.jsx`
  - `src/features/landing/components/SocialProofMarquee.jsx`
  - `src/features/landing/components/DashboardPreviewSection.jsx`
  - `src/features/landing/components/FinOpsLayersSection.jsx`
  - `src/features/landing/components/FeaturePillarsSection.jsx`
  - `src/features/landing/components/SavingsCalculatorSection.jsx`
  - `src/features/landing/components/PersonaBenefitsSection.jsx`
  - `src/features/landing/components/FinalCTASection.jsx`
  - `src/features/landing/components/Footer.jsx`
- **Features Completed:**
  - Three.js 3D WebGL Hero with glowing crystal infrastructure core, orbiting AWS service telemetry nodes (EC2, S3, RDS, Lambda, EKS), flowing particles, and pointer-tracking parallax.
  - Floating dimensional analytics cards with CSS 3D perspective transforms (`translateZ`, `rotateY`, `rotateX`).
  - Sticky frosted-glass navbar with active status pill and mobile menu drawer.
  - Interactive Live Dashboard Preview with date filters, KPI cards, SVG spend trendline with anomaly indicators, and service breakdown bars.
  - 4-Layer FinOps architecture interactive card stepper (Compute, Containers, Databases, Network Egress).
  - 6 Platform feature pillars (Cost Explorer, Budgets, Anomalies, Optimization, Reports, Integrations).
  - Interactive Cloud Waste & ROI Calculator with live slider calculations.
  - Segmented Persona Benefits (DevOps Engineers, Finance/FinOps, CTOs).
  - Final CTA glow banner and multi-column SaaS footer.
  - Complete 12-page React Router setup with graceful contract-compliant placeholder views for Pages 2–12.
- **Tests & Checks Run:**
  - `npm run build`: Vite build completed in 858ms with 0 errors.
  - Dev server running on `http://localhost:5173/` verified via `curl -I http://localhost:5173/` (HTTP 200 OK).
  - Automated browser inspection attempted via browser subagent; playwright binary install encountered an environment network restriction. Direct HTTP and build verification confirmed.
- **Decisions Made:**
  - Vanilla CSS design tokens with CSS 3D perspective and Three.js used to ensure zero framework bloat and maximum 60fps rendering performance.
  - Preserved pure JavaScript/JSX only (strictly no TypeScript).
- **Next Steps:** Pair 1 implements Login, Sign Up, and Executive Overview Dashboard.

### 2026-10-25 (Session 3) — Frontend-Only Scope Enforcement & Architecture Alignment
- **Scope:** Architectural cleanup and scope alignment — enforced strict frontend-only boundaries by eliminating client-side business calculation utilities.
- **Files Created/Modified/Deleted:**
  - `src/mocks/costData.js` (added `MOCK_SAVINGS_TIERS` static predefined lookup dataset)
  - `src/features/landing/components/SavingsCalculatorSection.jsx` (switched from dynamic formula math to static tier lookup)
  - `src/utils/calculations.js` (deleted completely)
  - `docs/PRD.md` (updated Section 5 to define strict Frontend-Only boundary)
  - `docs/LLD.md` (updated Section 2 to clarify presentation-only helper status of `currency.js` and eliminate client-side calculation engines)
  - `docs/TECH_STACK.md` (updated Analytics section to specify server-side responsibility for aggregations and calculations)
  - `docs/IMPLEMENTATION_PLAN.md` (updated Sections 1, 3, and 4 to reference predefined mock fixtures instead of client-side calculations)
  - `PROJECT_LOG.md` (recorded architectural scope correction and session history)
- **Features Completed:**
  - Removed domain business logic calculation engine from the frontend.
  - Aligned savings calculator UI with static mock tier lookup.
  - Aligned all documentation files (`PRD.md`, `LLD.md`, `TECH_STACK.md`, `IMPLEMENTATION_PLAN.md`, `PROJECT_LOG.md`) to explicitly document the strict frontend/backend boundary.
- **Tests & Checks Run:**
  - `npm run build`: Vite build completed cleanly with 0 errors.
  - Dev server active at `http://localhost:5173/` (HTTP 200 OK via `curl`).
  - Headless Chrome full-page screenshot visual verification.
- **Decisions Made:**
  - Business math strictly forbidden in `src/utils/` or frontend components; all values must come pre-computed in mock fixtures.
- **Next Steps:** Pair 1 implements Page 2 (Login) and Page 3 (Sign Up) with mock authentication state and form validation, followed by Page 4 (Executive Overview Dashboard).

### 2026-10-25 (Session 4) — Coda.co Visual Redesign & Art Direction
- **Scope:** Complete visual redesign of the Cloud Cost Dashboard landing page and shared design foundations using `https://coda.co/` as the primary reference.
- **Reference Audit:**
  - Live inspection of `https://coda.co/` completed. Identified key aesthetic patterns: Warm Cream (`#F8F9EB`) foundation contrasting with Deep Charcoal (`#202020`) theater modules, Olive Cream (`#EDEEE1`) bridges, Forest Green (`#003D21`) and Mint (`#AAFDC0`) signature accents, Archivo display typography with tight leading (`1.02`), 2-column bridge lockups (`.section-bridge`), squircle buttons, and glossy lacquer 3D centerpieces.
- **Files Created/Modified:**
  - `index.html`: Loaded Archivo (400–900) & Inter Google Fonts; removed legacy `class="dark"` from `<html>` tag to establish warm cream root.
  - `src/styles/index.css`: Rebuilt entire token hierarchy, typography clamp system, squircle/pill buttons, `.section-bridge`, card surfaces, and mobile viewport responsive rules.
  - `src/features/landing/components/CloudHero3D.jsx`: Created glossy forest-green Torus Knot sculpture with `MeshPhysicalMaterial` (roughness 0.14, clearcoat 1.0, transmission 0.15), 3-point studio lighting with mint rim light, orbiting telemetry nodes (EC2, S3, RDS, EKS, Lambda), pointer parallax, and accessible reduced-motion fallback.
  - `src/features/landing/components/Navbar.jsx`: Implemented frosted warm cream header, bold typography lockup, clean pill buttons, and responsive drawer.
  - `src/features/landing/components/HeroSection.jsx`: Coda-style bold typography hero, pill badge, pill CTA cluster, and 3D centerpiece showcase.
  - `src/features/landing/components/SocialProofMarquee.jsx`: Monochromatic enterprise customer strip with interactive hover quote popovers.
  - `src/features/landing/components/DashboardPreviewSection.jsx`: High-contrast Deep Charcoal theater container, 4 KPI cards, interactive SVG spend telemetry curve with anomaly callouts, and service breakdown bars.
  - `src/features/landing/components/FinOpsLayersSection.jsx`: 4-Layer Coda benefits stack on Olive Cream with squircle stepper arrows.
  - `src/features/landing/components/FeaturePillarsSection.jsx`: 6 Platform feature pillars on clean white cards with squircle arrow buttons.
  - `src/features/landing/components/SavingsCalculatorSection.jsx`: Enterprise scale metrics strip (`99.99%`, `300+`, `< 3 hrs`, `100%`) and interactive cloud waste benchmark frame.
  - `src/features/landing/components/PersonaBenefitsSection.jsx`: 3-column white card grid on warm cream for DevOps, Finance, and CTO personas.
  - `src/features/landing/components/FinalCTASection.jsx`: Rich Forest Green (`#003D21`) conversion container with mint pill button and trust badges.
  - `src/features/landing/components/Footer.jsx`: Deep Charcoal footer with multi-column links and live telemetry status indicator.
  - `src/features/landing/LandingPage.jsx`: Cleaned up container backgrounds and removed dark radial glows.
  - `src/components/feedback/PagePlaceholder.jsx`: Updated placeholder views for pages 2–12 with warm cream and clean white surface styling.
- **Tests & Checks Run:**
  - `npm run build`: Vite build completed in 876ms with 0 errors.
  - Dev server active at `http://localhost:5173/` verified via `curl -I http://localhost:5173/` (HTTP 200 OK).
  - Emulated mobile 390px viewport check via CDP: `vw: 390, bodyW: 390, docW: 390, wideElements: []` (zero horizontal overflow).
  - Verified mobile drawer toggle, responsive typography, and desktop/mobile layout hierarchy.
- **Decisions Made:**
  - Preserved pure JavaScript/JSX only (strictly no TypeScript).
  - Maintained strict frontend-only boundaries; no client calculation engines in `src/utils/`.
  - Dev server actively running on `http://localhost:5173/` for live user verification.
- **Next Steps:** Pair 1 implements Page 2 (Login) and Page 3 (Sign Up) with mock authentication state, followed by Page 4 (Executive Overview Dashboard).

### 2026-10-25 (Session 5) — CloudLens Rebranding & SaaS Product Elevation
- **Scope:** Rebranded product to **CloudLens** across all components, metadata, and copy. Elevated UI into an authentic, high-converting enterprise SaaS product.
- **Features Completed:**
  - Official brand adoption: **CloudLens** (Cloud Cost Intelligence & FinOps Platform).
  - Designed custom optical aperture SVG lens logo mark combining precision focus rings and cloud telemetry nodes in charcoal, forest green, and mint.
  - Upgraded Navbar with SaaS announcement badge, optical lens logo, revised SaaS product navigation ("Platform", "FinOps Layers", "ROI Benchmark", "Solutions", "Live Product Demo"), and dual action buttons ("Sign in", "Start Free Trial").
  - Overhauled Hero Section with SaaS status badge (`CloudLens v2.4 • AWS Qualified FinOps Software • SOC2 Type II`), high-impact headline ("Observe every cloud dollar. Optimized in real time."), dual CTAs ("Start 14-Day Free Trial", "Explore Interactive Demo"), and three trust signals ("5-min read-only IAM setup", "No credit card required", "AWS CUR 2.0 streaming").
  - Elevated 3D console with live telemetry console chrome (`CloudLens Ingestion Stream • us-east-1 • 14 Accounts Active`), and rich SaaS telemetry badges (Auto-Ingestion, Live MTD Spend with visual budget health bar).
  - Enriched Social Proof with a 4-metric SaaS enterprise proof bar (`$120M+` Ingested, `< 15 min` SLA, `34%` Waste Cut, `99.98%` Allocation Accuracy).
  - Modernized Dashboard Preview Section with `app.cloudlens.io/analytics` window chrome and CloudLens messaging.
  - Upgraded Final CTA section with an in-line email trial signup input (`developer@company.com`) and compliance trust marks (SOC2 Type II, ISO 27001, AWS Qualified).
  - Upgraded Footer with CloudLens aperture mark, live operational status widget (`All Systems Operational • 99.99% Uptime`), and `© 2026 CloudLens Inc.`
  - Restored extracted components from scratch back to `src/features/landing/components/`.
- **Files Modified:**
  - `index.html` (title, meta description, and aperture favicon)
  - `src/features/landing/components/Navbar.jsx`
  - `src/features/landing/components/HeroSection.jsx`
  - `src/features/landing/components/SocialProofMarquee.jsx`
  - `src/features/landing/components/DashboardPreviewSection.jsx`
  - `src/features/landing/components/FinOpsLayersSection.jsx`
  - `src/features/landing/components/PersonaBenefitsSection.jsx`
  - `src/features/landing/components/FinalCTASection.jsx`
  - `src/features/landing/components/Footer.jsx`
  - `PROJECT_LOG.md`
- **Tests & Checks Run:**
  - `npm run build`: Vite build completed in 876ms with 0 errors.
  - Dev server active at `http://localhost:5173/` verified via `curl -I http://localhost:5173/` (HTTP 200 OK).
- **Next Steps:** Pair 1 implements Page 4 (Executive Overview Dashboard) with KPI summary cards and spend trend charts.

### 2026-10-25 (Session 6) — Minimal Finance Theme Streamlining & Authentication Implementation
- **Scope:** Pair 1 Scope: Streamlined landing page to a minimal finance aesthetic adhering strictly to the user's 5-color specification, uncluttered the navigation bar to finance website standards, and fully implemented Page 2 (Login) and Page 3 (Sign Up).
- **Theme Specification Applied:**
  - Charcoal (`#202020`): Hero backgrounds and dark sections.
  - Warm cream (`#F8F9EB`): Main light background and text on dark.
  - Olive cream (`#EDEEE1`): Feature bands and alternate sections.
  - Mint green (`#AAFDC0`): Small highlights, decorative details, and primary accent buttons.
  - Muted olive (`#5A5A4F`): Secondary text on light backgrounds.
- **Features Completed:**
  - **Minimal Finance Navbar (`Navbar.jsx`):** Removed busy badges/announcements. Created clean, uncluttered finance navbar with brand mark, 4 essential links (`Product`, `Architecture`, `Savings ROI`, `Live Demo`), and sleek `Sign in` + `Get started` pill buttons.
  - **Charcoal Hero (`HeroSection.jsx`):** Rebuilt with Charcoal (`#202020`) background, Warm Cream (`#F8F9EB`) display typography, Mint Green (`#AAFDC0`) highlights, and the glossy forest-green Torus Knot 3D visual centerpiece.
  - **Streamlined Landing Page (`LandingPage.jsx`):** Eliminated redundant card grids to establish a tight, minimal 5-stage flow (Hero -> Telemetry Preview -> FinOps Layers -> ROI Benchmark -> Final CTA).
  - **User Authentication (Page 2 — Login, `LoginPage.jsx`):** Implemented client-side login form with email/password validation, show/hide password toggle, remember me checkbox, demo credentials 1-click login (`demo@cloudlens.io`), forgot password hint toast, loading state, and session navigation to `/overview`.
  - **User Registration (Page 3 — Sign Up, `SignupPage.jsx`):** Implemented onboarding registration form with full name, work email, organization name, real-time password strength meter (Weak/Good/Strong), terms of service confirmation, 1-click quick-fill sample info, and session transition to `/overview`.
  - **Routing Integration (`router.jsx`):** Connected `/login` and `/signup` to the new feature components, preserving clean placeholder fallbacks for Pages 4–12.
- **Files Modified/Created:**
  - `src/features/auth/LoginPage.jsx` (created)
  - `src/features/auth/SignupPage.jsx` (created)
  - `src/app/router.jsx` (wired `/login` and `/signup`)
  - `src/features/landing/components/Navbar.jsx` (redesigned)
  - `src/features/landing/components/HeroSection.jsx` (redesigned)
  - `src/features/landing/components/DashboardPreviewSection.jsx` (restyled)
  - `src/features/landing/components/FinalCTASection.jsx` (restyled)
  - `src/features/landing/LandingPage.jsx` (streamlined)
  - `PROJECT_LOG.md` (updated)
- **Tests & Checks Run:**
  - `npm run build`: Vite build completed cleanly in 886ms with 0 errors.
  - Localhost dev server: `curl -I http://localhost:5173/`, `http://localhost:5173/login`, and `http://localhost:5173/signup` verified returning HTTP 200 OK.
- **Decisions Made:**
  - Strict frontend-only architecture preserved: pure React + Vite + plain JavaScript/JSX (no TypeScript).
  - Mock authentication simulates real session transitions using client-side validation and timeout without requiring a live backend.
### 2026-10-25 (Session 7) — Folder Structure Flat Organization & Consolidation
- **Scope:** Cleaned and reorganized the entire codebase structure. Eliminated all nested subfolders (`src/features/*`, `src/components/feedback`, `src/services/data`, `src/app`, `scratch/`).
- **Structure Implemented:**
  - `src/components/`: All reusable and UI components in one flat directory (`CloudHero3D.jsx`, `DashboardPreviewSection.jsx`, `FeaturePillarsSection.jsx`, `FinOpsLayersSection.jsx`, `FinalCTASection.jsx`, `Footer.jsx`, `HeroSection.jsx`, `Navbar.jsx`, `PagePlaceholder.jsx`, `PersonaBenefitsSection.jsx`, `SavingsCalculatorSection.jsx`, `SocialProofMarquee.jsx`).
  - `src/pages/`: All page views in one flat directory (`LandingPage.jsx`, `LoginPage.jsx`, `SignupPage.jsx`).
  - `src/services/`: Direct service/repository modules (`costRepository.js`).
  - `src/mocks/`: Static mock data fixtures (`costData.js`).
  - `src/styles/`: Global stylesheets (`index.css`).
  - `src/utils/`: Common formatting and utility helpers (`currency.js`).
  - `src/`: Root application orchestration files (`App.jsx`, `router.jsx`, `main.jsx`).
- **Files Modified/Moved:**
  - Consolidated all components from `src/features/landing/components/` and `src/components/feedback/` into `src/components/`.
  - Moved pages from `src/features/landing/` and `src/features/auth/` into `src/pages/`.
  - Moved `App.jsx` and `router.jsx` directly to `src/`.
  - Moved `costRepository.js` directly to `src/services/`.
  - Deleted legacy folders: `src/features/`, `src/app/`, `src/services/data/`, `src/components/feedback/`, and root `scratch/`.
  - Updated relative import paths across all files to use direct single-level relative paths.
- **Tests & Checks Run:**
  - `npm run build`: Succeeded in 865ms with 0 errors.
  - Dev server active at `http://localhost:5173/` verified returning HTTP 200 OK.
- **Next Steps:** Pair 1 implements Page 4 (Executive Overview Dashboard).

### 2026-10-25 (Session 8) — Jords.co.uk UI Color Theme & Minimal Login/Sign Up
- **Scope:** Analyzed live site `https://www.jords.co.uk/` and adapted the UI color theme across the design system. Redesigned Page 2 (Login) and Page 3 (Sign Up) into clean, minimal, uncluttered experiences.
- **Theme Analysis from Jords.co.uk:**
  - Base Dark: `#0e0e16` (Deep Midnight / Obsidian)
  - Dark Surface / Cards: `#181824` with `#2a2a40` borders
  - Light Background: `#f8f8fc` with ambient radial glows (`#e0e0ff` periwinkle blur, `#ebfff5` mint blur)
  - Light Surface / Cards: `#ffffff` with hairline `#e0e0eb` borders
  - Primary Brand Accent: `#2d62ff` (Vibrant Electric Blue)
  - Success / Highlight: `#cef5ca` (Soft Mint Green)
  - Typography & Buttons: High-contrast typography with tight tracking; rounded pill buttons (`border-radius: 9999px`) in bold dark (`#181824`) and electric blue (`#2d62ff`).
- **Features Completed:**
  - **Simplified Login (`src/pages/LoginPage.jsx`):** Eliminated heavy 2-column feature blocks and marketing clutter. Rebuilt as a single focused card with brand aperture icon, email/password inputs, show/hide password toggle, subtle "Forgot password?" inline trigger, "⚡ Demo: Fill Sample Credentials" helper, and high-contrast pill button.
  - **Simplified Sign Up (`src/pages/SignupPage.jsx`):** Eliminated bloated multi-bar strength meters and role dropdowns. Built as a clean, single-card registration view with full name, work email, organization, password, and "⚡ Quick-Fill Sample Info" helper.
  - **Theme System Update (`src/styles/index.css`):** Configured Jords tokens (`#0e0e16`, `#181824`, `#f8f8fc`, `#2d62ff`, `#cef5ca`, `#575783`) and updated `.btn-pill-mint` to electric blue with white text.
  - **Navbar & Hero Update (`src/components/Navbar.jsx`, `src/components/HeroSection.jsx`):** Applied `#0e0e16` obsidian header background, `#2d62ff` brand mark, and high-contrast electric blue pill buttons.
- **Files Modified:**
  - `src/styles/index.css`
  - `src/pages/LoginPage.jsx`
  - `src/pages/SignupPage.jsx`
  - `src/components/Navbar.jsx`
  - `src/components/HeroSection.jsx`
  - `PROJECT_LOG.md`
- **Tests & Checks Run:**
  - `npm run build`: Succeeded in 947ms with 0 errors (bundle size reduced from 824kB to 814kB).
  - Dev server active at `http://localhost:5173/`, `http://localhost:5173/login`, and `http://localhost:5173/signup` verified returning HTTP 200 OK.
- **Next Steps:** Pair 1 implements Page 4 (Executive Overview Dashboard) at `/overview`.

### 2026-10-25 (Session 9) — Full Light Theme Conversion, 3D Hero Removal & Demo Autofill Removal
- **Scope:** Converted the entire website to a clean, modern, full light theme. Completely removed the 3D rotating object canvas from the Hero section. Removed the demo-fill buttons from both Login and Sign Up pages. Prepared the implementation plan for Page 4 (Executive Overview Dashboard).
- **Features Completed:**
  - **3D Rotating Object Removal (`HeroSection.jsx`):** Removed `CloudHero3D` canvas completely. Replaced with clean light-theme KPI highlight cards (Active Telemetry, MTD Run-Rate, Read-Only IAM isolation).
  - **Full Light Theme Conversion:**
    - `src/styles/index.css`: Replaced dark backgrounds with crisp white (`#ffffff`) and soft tinted light background (`#f8f8fc`), hairline borders (`#e0e0eb`), deep charcoal text (`#181824`), and muted secondary text (`#575783`).
    - `src/pages/LandingPage.jsx`: Main container converted to `#ffffff`.
    - `src/components/Navbar.jsx`: Light glassmorphism navigation bar (`rgba(255, 255, 255, 0.9)`), deep text, dark pill button.
    - `src/components/DashboardPreviewSection.jsx`: Replaced dark theater frame with a pristine light SaaS console frame (`#ffffff`, border `#e0e0eb`, shadow `0 24px 60px -15px rgba(24, 24, 36, 0.08)`).
    - `src/components/FinOpsLayersSection.jsx`: Layer cards converted to light theme with high-contrast electric blue highlight border on the active card.
    - `src/components/SavingsCalculatorSection.jsx`: Scale metrics and calculator widget frame converted to clean light theme.
    - `src/components/FinalCTASection.jsx`: Converted to light surface (`#f8f8fc`, `#ffffff` input, `#181824` button).
    - `src/components/Footer.jsx`: Converted to light footer (`#ffffff`, border `#e0e0eb`, text `#575783`).
  - **Login & Sign Up Streamlining:**
    - Removed "⚡ Demo: Fill Sample Credentials" button from `src/pages/LoginPage.jsx`.
    - Removed "⚡ Quick-Fill Sample Info" button from `src/pages/SignupPage.jsx`.
- **Files Modified:**
  - `src/styles/index.css`
  - `src/pages/LandingPage.jsx`
  - `src/components/Navbar.jsx`
  - `src/components/HeroSection.jsx`
  - `src/components/DashboardPreviewSection.jsx`
  - `src/components/FinOpsLayersSection.jsx`
  - `src/components/SavingsCalculatorSection.jsx`
  - `src/components/FinalCTASection.jsx`
  - `src/components/Footer.jsx`
  - `src/pages/LoginPage.jsx`
  - `src/pages/SignupPage.jsx`
  - `PROJECT_LOG.md`
- **Tests & Checks Run:**
  - `npm run build`: Succeeded in 651ms with 0 errors. Bundle size reduced from 814 kB down to 332 kB (60% weight reduction).
  - Dev server active at `http://localhost:5173/`, `http://localhost:5173/login`, and `http://localhost:5173/signup` verified returning HTTP 200 OK.
- **Next Steps:** Pair 1 implements Page 4 (Executive Overview Dashboard) at `/overview`.

### 2026-10-26 (Session 10) — Page 4: Executive Overview Dashboard Implemented
- **Scope:** Pair 1 Scope: Implemented Page 4 (Executive Overview Dashboard at `/overview`) adhering to the approved implementation plan artifact and full light theme design system.
- **Features Completed:**
  - **Platform Sidebar Navigation (`src/components/AppSidebar.jsx`):** Persistent left-hand sidebar navigation for all 12 platform views with active route highlights, category tags, notification badges, and user profile indicator.
  - **Dashboard Topbar Header (`src/components/DashboardHeader.jsx`):** Header bar with breadcrumbs, live ingestion badge, multi-account switcher (`Production Core` vs `Staging & Dev` vs `All Consolidated`), date range indicator (`October 2026`), and CSV export with toast confirmation.
  - **KPI Summary Metric Grid (`src/components/KPISummaryGrid.jsx`):** 4-card metric strip displaying Total MTD Spend (`$42,850.40`, `+12.4%` MoM), Budget Utilization (`85.7%` progress bar with `$7,149.60` cushion), Active Flagged Anomalies (`3 Alerts`, `2 New`), and Identified Recoverable Savings (`$6,840.00/mo`).
  - **Daily Spend Trajectory Curve (`src/components/SpendTrendChart.jsx`):** High-precision SVG time-series chart showing 30-day spend curve, daily budget baseline ($1,610/day), anomaly callout markers, and interactive hover tooltips with daily delta calculations.
  - **Top Cost Drivers Breakdown (`src/components/TopServicesCard.jsx`):** Proportional service consumption breakdown across Amazon EC2, RDS, S3, Lambda, and EKS with percentage tracks and direct link to Cost Explorer.
  - **Operational Triage & Governance Hub (`src/components/RecentAnomaliesCard.jsx` & `OverviewPage.jsx`):** Live anomaly alert list showing triggered rules (`SURGE-DEV-NAMESPACE`, `UNPLANNED-MULTI-AZ`), financial surge impacts, severity badges, and direct links to Budgets and Right-Sizing Advisor.
  - **Page Orchestration & Data Repository Integration (`src/pages/OverviewPage.jsx`):** Full page component consuming `getOverviewSummary()` from `src/services/costRepository.js`, with loading spinner and error retry states.
  - **Router Integration (`src/router.jsx`):** Wired `/overview` to `OverviewPage`.
- **Files Created/Modified:**
  - `src/components/AppSidebar.jsx` (created)
  - `src/components/DashboardHeader.jsx` (created)
  - `src/components/KPISummaryGrid.jsx` (created)
  - `src/components/SpendTrendChart.jsx` (created)
  - `src/components/TopServicesCard.jsx` (created)
  - `src/components/RecentAnomaliesCard.jsx` (created)
  - `src/pages/OverviewPage.jsx` (created)
  - `src/router.jsx` (modified)
  - `PROJECT_LOG.md` (updated)
- **Tests & Checks Run:**
  - `npm run build`: Succeeded in 709ms with 0 errors.
  - Dev server active at `http://localhost:5173/overview` verified returning HTTP 200 OK.
- **Next Steps:** Pair 1 implements Page 5 (Multidimensional Cost Explorer at `/costs`), Page 6 (Budgets & Pacing at `/budgets`), and Page 7 (Anomaly Detection Center at `/anomalies`).

### 2026-10-26 (Session 11) — FinOps Terminology Eradication, Auth Back-to-Home Navigation & Pages 5–7 Plan
- **Scope:** 
  1. Complete removal of all instances of "FinOps" across the entire codebase in favor of "CloudLens" and "Cloud Cost Management".
  2. Added prominent "← Back to home" navigation buttons on both Login and Sign Up pages.
  3. Prepared comprehensive implementation plan for the next 3 primary pages directly linked to Overview (Page 5: Cost Explorer, Page 6: Budgets, Page 7: Anomalies).
  4. Adhering strictly to review-first workflow: no git commits made.
- **Features Completed:**
  - **Terminology Cleanup ("FinOps" $\rightarrow$ "CloudLens" / "Cloud Cost Management"):**
    - `index.html`: Updated page title and meta description.
    - `src/components/SavingsCalculatorSection.jsx`: Replaced "FinOps Foundation industry benchmarks" with "verified cloud cost industry benchmarks".
    - `src/components/SocialProofMarquee.jsx`: Replaced roles and copy to "Cloud Cost Lead" and "Trusted by engineering and finance teams at scale".
    - `src/components/Footer.jsx`: Replaced platform descriptors with "cloud cost intelligence".
    - `src/components/FinalCTASection.jsx`: Updated badge to "CloudLens Cloud Cost Platform".
    - `src/components/AppSidebar.jsx`: Updated user profile title to "Cloud Cost Lead".
    - `src/pages/OverviewPage.jsx`: Updated section heading to "Cloud Cost Governance & Health".
    - `src/components/PersonaBenefitsSection.jsx`: Updated title to "Finance & Operations Leaders".
    - `src/components/FinOpsLayersSection.jsx`: Renamed to `src/components/InfrastructureLayersSection.jsx` and updated imports in `src/pages/LandingPage.jsx`.
    - Grep verification confirms **0 occurrences of "finops"** remain in `src/` and `index.html`.
  - **Auth Navigation Enhancement (`src/pages/LoginPage.jsx` & `src/pages/SignupPage.jsx`):**
    - Added dedicated `← Back to home` pill navigation buttons at the top of the authentication card container linking cleanly to `/`.
  - **Implementation Plan Generated:**
    - Documented in `next_3_pages_implementation_plan.md` covering architecture, data repository integration, state management, layouts, and interactive triage workflows for Pages 5, 6, and 7.
- **Files Created/Modified:**
  - `index.html` (modified)
  - `src/components/AppSidebar.jsx` (modified)
  - `src/components/FinalCTASection.jsx` (modified)
  - `src/components/Footer.jsx` (modified)
  - `src/components/PersonaBenefitsSection.jsx` (modified)
  - `src/components/SavingsCalculatorSection.jsx` (modified)
  - `src/components/SocialProofMarquee.jsx` (modified)
  - `src/pages/LandingPage.jsx` (modified)
  - `src/pages/LoginPage.jsx` (modified)
  - `src/pages/OverviewPage.jsx` (modified)
  - `src/pages/SignupPage.jsx` (modified)
  - `src/components/InfrastructureLayersSection.jsx` (renamed from FinOpsLayersSection.jsx)
  - `PROJECT_LOG.md` (updated)
- **Tests & Checks Run:**
  - `npm run build`: Succeeded in 627ms with 0 errors.
  - HTTP curl checks: `http://localhost:5173/`, `/login`, `/signup`, `/overview` all returned HTTP 200 OK.
  - Case-insensitive grep across `src/` and `index.html` for `finops` returned 0 matches.
- **Decisions Made & Rules Adhered:**
  - Strictly no `git commit` or `git push` performed, awaiting explicit user review and go-ahead.
- **Next Steps:** Implement Page 5 (`/costs`), Page 6 (`/budgets`), and Page 7 (`/anomalies`) upon plan approval.

### 2026-10-26 (Session 12) — Pages 5, 6, and 7 Implemented (Cost Explorer, Budgets, Anomalies)
- **Scope:** Pair 1 Scope: Implemented the next 3 primary pages linked to Overview following user plan approval:
  1. **Page 5: Multidimensional Cost Explorer (`/costs`)**
  2. **Page 6: Budgets & Alerting (`/budgets`)**
  3. **Page 7: Anomaly Detection Center (`/anomalies`)**
  4. Adhered strictly to **no git commit** constraint until user finishes full review.
- **Features Completed:**
  - **Page 5: Cost Explorer (`src/pages/CostExplorerPage.jsx`):**
    - Multi-dimensional filtering (Service, Region, Environment) with instant dynamic query updates and reset capability.
    - Aggregated quick metric cards (Filtered Total Spend, Matched Line Items, Daily Run-Rate Average).
    - Daily Spend Trajectory visualizer with interactive SVG column bars.
    - Granular line-item table with multi-column sorting (Date, Service, Amount), real-time search filtering, and client-side pagination (8 rows/page).
    - Functional "Export CSV" feature generating and downloading client-side `.csv` files with active filter parameters.
  - **Page 6: Budgets & Alerting (`src/pages/BudgetsPage.jsx`):**
    - Macro budget card showing overall spending ceiling ($50,000 cap), $42,850.40 current spend (85.7% consumed), $1,714/day burn velocity, and days remaining.
    - Active policy cards grid displaying per-service and per-environment guardrails with color-coded utilization tracks (healthy, warning, critical).
    - Interactive "Create Budget Policy" modal with category, cap, warning/critical threshold percent inputs, and Slack channel designation.
    - Interactive "Edit Thresholds" modal allowing in-memory parameter updates.
  - **Page 7: Anomaly Detection Center (`src/pages/AnomaliesPage.jsx`):**
    - High-level KPI strip highlighting Active Flags (3), Uninvestigated (2), Total Financial Surge (+$1,745.00/day), and Detection Latency (<2.5 hours).
    - Severity and status filtering with search by rule or resource ID.
    - Anomaly triage feed cards with baseline vs. observed peak spend, surge amounts, and rule badges.
    - Interactive triage controls: "Acknowledge", "Mark as Resolved", and "Dismiss (False Positive)" live state transitions.
    - Deep-dive "Investigate Root Cause" modal displaying automated diagnosis and actionable remediation guidance.
  - **Data Access & Routing (`src/mocks/costData.js`, `src/services/costRepository.js`, `src/router.jsx`):**
    - Added `MOCK_BUDGETS` and `MOCK_ANOMALIES` datasets and expanded `MOCK_COST_RECORDS`.
    - Extended `costRepository.js` with `getBudgets()` and `getAnomalies()`.
    - Wired `/costs`, `/budgets`, and `/anomalies` in `AppRouter`.
- **Files Created/Modified:**
  - `src/pages/CostExplorerPage.jsx` (created)
  - `src/pages/BudgetsPage.jsx` (created)
  - `src/pages/AnomaliesPage.jsx` (created)
  - `src/mocks/costData.js` (modified)
  - `src/services/costRepository.js` (modified)
  - `src/router.jsx` (modified)
  - `PROJECT_LOG.md` (updated)
- **Tests & Checks Run:**
  - `npm run build`: Succeeded in 647ms with 0 errors (431 kB bundle size).
  - HTTP checks: `http://localhost:5173/costs`, `/budgets`, `/anomalies` all returned HTTP 200 OK.
  - Git status: Verified uncommitted; zero commits or pushes executed.
- **Next Steps:** Await user review and confirmation before committing or advancing to next pages.

### 2026-10-26 (Session 13) — Pages 8 & 9 Implemented (Optimization, Reports)
- **Scope:** Pair 2 Scope: Implemented Page 8 (Rightsizing & Cost Optimization at `/optimization`) and Page 9 (Financial Reports & Export Engine at `/reports`) following established Pair 1 architecture, design system, and data repository patterns.
- **Features Completed:**
  - **Page 8: Rightsizing & Cost Optimization (`src/pages/OptimizationPage.jsx`):**
    - KPI Summary Strip: Est. Monthly Savings, Est. Annual Recovery, Idle Resources Found, Rightsizing Opportunities (all labeled as estimates).
    - Savings Disclaimer Banner: Clearly marks all figures as pre-computed demo estimates; no AI-generated recommendations.
    - Triple Filter Bar: Category (All/Compute/Database/Storage/Network), Impact (All/High/Medium/Low), Status (All/New/In Review/Applied/Dismissed) + search by title or resource ID.
    - 8 Recommendation Cards: Category icon, service badge, impact badge, status badge, description, current vs. recommended spec, estimated monthly/annual savings panel.
    - Live State Transitions: "Mark Applied" and "Dismiss" buttons update card status in real time with toast confirmation.
    - Detail Modal: Full resource stats grid, spec comparison panel (current to recommended), analysis text, savings breakdown with disclaimer, and close/apply actions. Click outside closes modal.
    - Loading, empty, and error states.
  - **Page 9: Financial Reports & Export Engine (`src/pages/ReportsPage.jsx`):**
    - Report Type Tabs: Executive Summary, Service Breakdown, Team Allocation, Daily Trend — pill toggle with active state.
    - **Executive Summary**: 3 KPI tiles (MTD Spend, Budget Utilization with progress bar, EOM Forecast), top 5 services horizontal bar chart.
    - **Service Breakdown**: Fully sortable table with region, environment pills, MoM change directional icons, and spend proportion bars.
    - **Team Allocation**: Team-level cost attribution table with cost center codes, headcount, primary service, spend, % share, and allocation bars.
    - **Daily Trend**: SVG line chart with area fill (25 days), dashed budget baseline at $1,610/day, anomaly dot markers with pulse ring on Oct 23, axis labels, legend.
    - **Export CSV**: Downloads active report as `.csv` with `cloudlens-{reportType}-{date}.csv` filename. States: loading (spinner), success (green), error (red).
    - Loading, empty, and error states.
  - **Data Access (`src/mocks/costData.js`, `src/services/costRepository.js`):**
    - Added `MOCK_OPTIMIZATION_RECOMMENDATIONS` (8 records across Compute, Database, Storage, Network).
    - Added `MOCK_REPORTS` fixture (executiveSummary, serviceBreakdown, teamAllocation, dailyTrend).
    - Added `getOptimizationRecommendations(filters)` and `getReportData(type)` to repository.
  - **Routing (`src/router.jsx`):** Replaced placeholder routes for `/optimization` and `/reports` with real component imports.
- **Files Created/Modified:**
  - `src/pages/OptimizationPage.jsx` (created)
  - `src/pages/ReportsPage.jsx` (created)
  - `src/mocks/costData.js` (appended `MOCK_OPTIMIZATION_RECOMMENDATIONS` and `MOCK_REPORTS`)
  - `src/services/costRepository.js` (added `getOptimizationRecommendations()` and `getReportData()`)
  - `src/router.jsx` (replaced placeholders for pages 8 and 9)
  - `PROJECT_LOG.md` (updated)
- **Tests & Checks Run:**
  - `npm run build`: Succeeded in 5.77s with 0 errors. Bundle: 478 kB, 1985 modules transformed.
  - `npm install` run to restore node_modules (were absent post-session reset); 0 vulnerabilities found.
- **Decisions Made:**
  - Savings labeled as estimates per IMPLEMENTATION_PLAN constraint; no AI recommendations.
  - No new npm packages introduced — SVG charts hand-coded inline.
  - Team cost allocation includes footer note clarifying mock data nature; no real tagging implied.
  - No `git commit` or `git push` performed; awaiting user review.
- **Known Issues:** Pages 10 (Integrations), 11 (Notifications), 12 (Settings) remain as placeholders.
- **Next Steps:**
  1. User reviews and approves Pages 8 and 9.
  2. Implement Pages 10, 11, 12.
  3. Frontend integration testing across all 12 routes.
  4. Begin Phase 4: Express modular monolith + MySQL schema.

### 2026-10-26 (Session 14) — Pair 2 Pages Integrated
- **Scope:** Integrated Pair 2 pages 8–12 with the existing frontend and resolved the active merge between local page work and `origin/main`.
- **Files Changed:** `src/router.jsx`, `src/services/costRepository.js`, `src/mocks/costData.js`, `src/pages/OptimizationPage.jsx`, `src/pages/ReportsPage.jsx`, `src/pages/IntegrationsPage.jsx`, `src/pages/NotificationsPage.jsx`, `src/pages/SettingsPage.jsx`, and this log.
- **Features Completed:** Wired all five Pair 2 routes to their implemented pages; retained Optimization/Reports fixtures and repository functions. Updated Integrations to identify sample AWS data and a simulated sync that does not contact AWS. Updated Notifications and Settings to clarify demo/session-only behavior; disabled the unavailable Slack webhook field.
- **Tests/Checks:** `npm run build` passed after resolving route/repository conflicts and again after page updates (Vite production build, 1,987 modules transformed). `git diff --check` reported no whitespace errors.
- **Merge:** Combined Pair 1's existing pages 10–12 with the Pair 2 Optimization/Reports implementation; no shared route or repository functions were dropped.
- **Git:** Integrated commit `b0caa93` was pushed to `origin/main`; local and remote `main` matched after push. The follow-up log-only commit was recorded as `63a8365`.
- **Known Issues:** Full interactive/browser verification across all 12 routes remains to be completed. Provider data and settings remain mock-only; no AWS connection or server persistence exists.
- **Next Steps:** Verify all 12 routes and primary interactions, then prepare the frontend sign-off and Phase 4 database decision.

### 2026-10-26 (Session 15) — Project Log Status Reconciliation
- **Scope:** Updated the current-status and next-actions sections to distinguish existing UI implementation from team-approved product decisions, consistent with the PRD and `AGENTS.md`.
- **Files Changed:** `PROJECT_LOG.md` only.
- **Features Completed:** None; no product or code changes were made.
- **Tests/Checks:** No application tests run (log-only change). Confirmed the worktree was clean before this update and the latest commit was `63a8365` (`docs: record Pair 2 page push`).
- **Known Issues/Blockers:** Route and interaction verification remains outstanding; product-name/design approval and the MySQL access decision remain open.
- **Decisions Made:** Did not claim new implementation progress. Existing visual styling is recorded as implemented UI, not as an approved design direction.
- **Shared Files/Contracts Changed:** None.
- **Next Steps / Suggested Owners:** Integration lead and both pairs to verify the 12 routes and main interactions; team to confirm product naming/design and MySQL access approach; backend owner to start Phase 4 after frontend sign-off.
- **Handover:** Pair 1 and Pair 2 can continue with the existing implementation. No ownership or contract changes were made.

### 2026-10-27 (Session 16) — Remove Copilot Commit Attribution
- **Scope:** Removed the Copilot co-author trailer from the latest published `main` commit at the repository owner's request and with explicit approval to rewrite published history.
- **Files Changed:** `PROJECT_LOG.md`.
- **Features Completed:** None; no application behavior changed. Updated the latest commit metadata so GitHub no longer attributes it to Copilot.
- **Tests/Checks:** Verified the replacement commit message has no Copilot attribution; `git diff --check` passed. No application tests run.
- **Decisions Made:** Rewrote only the latest commit using a lease-protected force push; prior commit history was left unchanged.
- **Known Issues/Blockers:** GitHub contributor counts may take time to refresh.
- **Next Steps / Suggested Owners:** Repository owner to check the contributor list once GitHub recalculates it; existing frontend verification and team decisions remain as listed above.
- **Handover:** No application files or shared contracts changed.

### 2026-11-15 (Session 17) — Monorepo Restructure & Express Backend Basic Setup
- **Scope:** Moved all frontend files into dedicated `frontend/` directory; created and initialized `backend/` directory with a clean modular monolith Node.js + Express setup according to `docs/LLD.md` Section 6, `docs/API_SPEC.md`, and `docs/DATA_MODEL.md`.
- **Files Created/Moved:**
  - Moved to `frontend/`: `src/`, `index.html`, `vite.config.js`, `package.json`, `package-lock.json`, `.env.example`, `frontend/README.md`.
  - Created root: `README.md` (monorepo overview).
  - Created in `backend/`:
    - `package.json`, `.env.example`, `.gitignore`, `README.md`
    - `src/server.js`, `src/app.js`
    - `src/config/env.js`
    - `src/shared/database/db.js`, `src/shared/errors/AppError.js`, `src/shared/validation/validator.js`
    - `src/middleware/errorHandler.js`, `src/middleware/notFoundHandler.js`
    - `src/modules/health/` (`healthRoutes.js`, `healthController.js`)
    - `src/modules/auth/` (`authRoutes.js`, `authController.js`)
    - `src/modules/overview/` (`overviewRoutes.js`, `overviewController.js`)
    - `src/modules/costs/` (`costRoutes.js`, `costController.js`)
    - `src/modules/budgets/` (`budgetRoutes.js`, `budgetController.js`)
    - `src/modules/anomalies/` (`anomalyRoutes.js`, `anomalyController.js`)
    - `src/modules/recommendations/` (`recommendationRoutes.js`, `recommendationController.js`)
    - `src/modules/providers/` (`providerRoutes.js`, `providerController.js`)
    - `src/modules/notifications/` (`notificationRoutes.js`, `notificationController.js`)
    - `src/modules/settings/` (`settingRoutes.js`, `settingController.js`)
    - `sql/schema.sql` (MySQL relational DDL schema)
    - `tests/health.test.js` (Automated integration test suite)
- **Features Completed:**
  - Clear separation between client and server packages.
  - Express server scaffolded with CORS, JSON body parser, and `/api/v1` versioned routing.
  - Standardized error and 404 response envelopes.
  - Starter domain modules with baseline REST contracts matching `docs/API_SPEC.md`.
  - MySQL database connection pool abstraction with fallback diagnostics when offline.
  - Complete MySQL schema DDL script for transactional FinOps tables.
- **Tests/Checks:** Verified directory layout, file creations, and syntax across all modules.
- **Decisions Made:** Followed `docs/LLD.md` Section 6 to avoid flat or chaotic files later. All domain modules are organized as lightweight stubs returning predictable mock contracts so frontend integration can start immediately.
- **Known Issues/Blockers:** Backend dependencies (`express`, `cors`, `dotenv`, `mysql2`) need standard `npm install` run in an environment with outbound network access.
- **Next Steps:** Run `npm install` in `backend/`, test start script (`npm run dev`), run schema on local MySQL instance, and wire frontend repositories to call `/api/v1` endpoints.

### 2026-11-15 (Session 18) — Milestone 1: Neon Database Architecture & Backend Foundation
- **Scope:** Initialized production-grade Neon PostgreSQL backend foundation according to user specification and architectural guidelines.
- **Files Created/Modified:**
  - `backend/package.json`: Configured ES modules and installed `express`, `pg`, `dotenv`, `cors`, `bcryptjs`, `jsonwebtoken`, `multer`, `nodemon`.
  - `backend/.env.example`: Added detailed configuration template for Neon PostgreSQL connection strings (`DATABASE_URL` pooled and `DIRECT_URL` direct) and JWT secrets.
  - `backend/src/config/env.js`: Environment variable loader with fallback defaults.
  - `backend/src/config/db.js`: Neon PostgreSQL client configuring dual connection pools (pooled connection for app queries, direct connection for DDL migrations) with SSL support and diagnostic check function.
  - `backend/src/utils/AppError.js` & `backend/src/utils/validator.js`: Centralized error class and validation utilities.
  - `backend/src/middleware/errorHandler.js` & `backend/src/middleware/notFoundHandler.js`: Standard error handlers conforming to `docs/API_SPEC.md`.
  - `backend/src/app.js`: Express app mounting CORS, JSON parser, request ID middleware, and `/api/v1/health` with live database health diagnostics.
  - `backend/database/migrations/001_initial_schema.sql`: PostgreSQL DDL migration with 7 normalized tables (`users`, `cloud_accounts`, `billing_imports`, `cost_records`, `budgets`, `anomalies`, `sync_history`) using UUID primary keys, foreign keys, numeric columns, indexes, and strict user-level data isolation.
  - `backend/database/migrate.js`: Direct migration runner executing pending `.sql` migrations.
  - `backend/tests/health.test.js`: Integration test suite testing `/`, `/api/v1/health`, and 404 handler.
- **Features Completed:**
  - Complete backend foundation with Node.js + Express and ES modules.
  - Neon PostgreSQL connection setup with SSL and non-blocking diagnostic health check.
  - Database migration runner and initial normalized schema for all 7 required entities.
  - Full dependency installation in `backend/node_modules`.
- **Tests/Checks Run:**
  - `npm test` in `backend/`: 4/4 subtests passed (`GET /`, `GET /api/v1/health`, `GET /unknown-route`).
- **Decisions Made:**
  - Replaced MySQL baseline with PostgreSQL on Neon using `pg` as requested.
  - Separated pooled connection (`DATABASE_URL`) for runtime queries from direct connection (`DIRECT_URL`) for migrations.
  - Preserved existing frontend files completely untouched.
- **Known Issues / Awaiting User Input:**
  - Neon connection strings (`DATABASE_URL` and `DIRECT_URL`) need to be provided in `backend/.env` to run live queries and migrations against Neon.
- **Next Steps:**
  - User configures `backend/.env` with Neon credentials.
  - Run database migrations (`npm run migrate`).
  - Proceed to Milestone 2 (Sample CSV download, inspection, monthly splitter, and ingestion engine).

### 2026-11-15 (Session 19) — Neon PostgreSQL Connection Verification & db-test Endpoint
- **Scope:** Established Neon PostgreSQL connection architecture with the `pg` driver, created connection diagnostic endpoint `GET /api/v1/db-test`, verified `.gitignore` rules for credentials, and added CLI test script.
- **Files Created/Modified:**
  - `backend/.gitignore`: Verified that `.env` and `.env*.local` are strictly ignored.
  - `backend/.env.example`: Configured complete template with connection instructions for Neon pooled and direct URLs.
  - `backend/.env`: Created local environment file (untracked/ignored by git) initialized with placeholders ready for user's Neon connection strings.
  - `backend/src/config/env.js`: Improved path resolution to load `backend/.env` reliably regardless of execution working directory.
  - `backend/src/config/db.js`: Configured `pg.Pool` connection pool with SSL (`rejectUnauthorized: false`) for Neon, parameterized query helper, and diagnostic function querying `NOW()`, `current_database()`, and `version()`.
  - `backend/src/shared/database/db.js`: Unified shared database access by re-exporting Neon PostgreSQL pool and query methods from `config/db.js`.
  - `backend/src/app.js`: Added `GET /api/v1/db-test` endpoint returning structured JSON diagnostics (200 on connection, 503 if not yet configured, 500 on network/auth failure).
  - `backend/src/server.js`: Added EADDRINUSE fallback handler (ports 5000 -> 5001) for macOS AirPlay compatibility and logged `GET /api/v1/db-test`.
  - `backend/src/test-db.js`: Created dedicated CLI diagnostic script that can be run with `npm run test:db`.
  - `backend/package.json`: Added `test:db` script and verified `pg` dependency.
  - `backend/tests/health.test.js`: Added automated test for `GET /api/v1/db-test`.
- **Tests & Checks Run:**
  - `npm test` in `backend/`: 5/5 subtests passed (`GET /`, `GET /api/v1/health`, `GET /api/v1/db-test`, `GET /unknown-route`).
  - CLI diagnostic test (`npm run test:db`): Verified graceful diagnosis reporting when `DATABASE_URL` is awaiting user credentials.
  - HTTP test: Verified server starts and responds to `GET /api/v1/db-test` with structured diagnostic payload.
  - Git ignore check: Verified `git check-ignore -v backend/.env` confirms credentials file is not tracked.
- **Next Steps:**
  - Proceed to Milestone 2 (Sample CSV download, inspection, monthly splitter, and ingestion engine).

### 2026-11-15 (Session 20) — Neon Setup, Deployment & End-to-End Verification
- **Scope:** Initialized and provisioned Neon PostgreSQL on branch `production` for project `long-water-00948358` (org `org-restless-shadow-64444400`), pulled environment variables, applied relational migrations, and verified end-to-end functionality across build and live runtime.
- **Operations Executed:**
  - Installed `neon@latest` globally (`npm i -g neon@latest`, v9.5.0).
  - Linked project: `neon init -y --org-id org-restless-shadow-64444400 --project-id long-water-00948358 --branch production --services postgres`.
  - Authenticated and deployed: `neon deploy` successfully applied branch policy and pulled 5 variables into `.env.local` (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEON_BRANCH`, `NEON_BRANCH_ID`, `NEON_FUNCTION_HOST_SUFFIX`).
  - Synced connection strings into `backend/.env` (both files strictly ignored by git).
  - Executed database migrations: `npm run migrate` in `backend/` created all 7 core normalized tables (`users`, `cloud_accounts`, `billing_imports`, `cost_records`, `budgets`, `anomalies`, `sync_history`, plus `_schema_migrations`) on Neon PostgreSQL.
  - Verified `npm run build` passes cleanly in 745ms (1,987 modules transformed, 0 errors).
  - Verified live runtime via `GET /api/v1/health` and `GET /api/v1/db-test`: both returned HTTP 200 with live server timestamps and `neondb` database confirmation.
- **Files Created/Modified:**
  - `neon.ts`: Provisioning config file for Neon services.
  - `.env.local`: Pulled Neon environment variables.
  - `package.json`: Root package with monorepo build and development scripts.
  - `backend/.env`: Updated with live Neon pooled and direct credentials.
  - `backend/src/config/env.js`: Wired to load root `.env.local` and `DATABASE_URL_UNPOOLED`.
  - `backend/tests/health.test.js`: Clean connection pool teardown.
  - `PROJECT_LOG.md`: Documented Session 20.
- **Tests & Checks Run:**
  - `npm run build`: Succeeded in 745ms with 0 errors.
  - `npm run test:db`: Verified CLI connection diagnostic to `ep-red-fire-a7emdong-pooler.ap-southeast-2.aws.neon.tech/neondb` returning PostgreSQL 18.7.
  - `npm test` in `backend/`: 5/5 automated test suites passed.
  - Direct SQL query: Verified all 7 application tables exist in `public` schema in Neon.
  - HTTP checks: Verified `GET /api/v1/health` and `GET /api/v1/db-test` return HTTP 200 with database health status.
- **Next Steps:**
  - Complete Milestone 1 inspection, dataset profiling, and backend folder consolidation.

### 2026-11-22 (Session 22) — Preflight Neon Schema Inspection, Migration 002 & Ingestion Engine Validation
- **Scope:** Completed full inspection of existing Neon schema constraints and columns; prepared `002_schema_simplification.sql`; designed streaming CSV parser and batch importer service; resolved server port conflict logging; tested migration and 100-row sample inside a safe transaction rollback.
- **Operations Executed:**
  - Queried `information_schema` and `pg_indexes` on live Neon PostgreSQL to inspect exact column nullability, foreign keys, and indexes. Confirmed that `cloud_accounts.is_demo` already exists, `cost_records.currency` already exists, and identified that `user_id` required `DROP NOT NULL` for demo data.
  - Drafted `backend/database/migrations/002_schema_simplification.sql` adhering strictly to user requirements: removed invalid `COALESCE` table constraints, added demo support without fake user accounts, dropped rigid `uq_user_idempotency`, and added dataset columns (`team`, `resource_id`, `instance_type`, `unit_cost`).
  - Built streaming parser (`syntheticParser.js`) and transactional batch importer (`billing.service.js`) with SHA-256 file-level deduplication.
  - Executed automated dry-run verification (`backend/tests/verify_migration_and_sample.js`): executed Migration 002 DDL, created demo cloud account, created demo billing import, and batch inserted 100 sample records into Neon PostgreSQL, verified aggregations, and safely rolled back the transaction. Confirmed database remains in pristine state (0 rows).
  - Fixed server port collision handler in `backend/src/server.js` to log clear, actionable instructions regarding macOS AirPlay Receiver instead of silent fallback.
- **Files Created/Modified:**
  - `backend/database/migrations/002_schema_simplification.sql`: Migration 002 (ready for user review).
  - `backend/src/modules/billing/syntheticParser.js`: Streaming CSV parser with file hashing and validation.
  - `backend/src/modules/billing/billing.service.js`: Reusable transactional batch importer.
  - `backend/src/server.js`: Explicit port collision logging with actionable macOS guidance.
  - `backend/tests/verify_migration_and_sample.js`: Automated preflight verification test.
  - `PROJECT_LOG.md`: Documented Session 22.
- **Tests & Checks Run:**
  - `npm test`: 5/5 backend tests passed.
  - Preflight verification test: DDL executed cleanly, batch insert passed, aggregate queries verified, transaction rolled back safely.
  - Confirmed 0 modifications to `frontend/`.
### 2026-11-30 (Session 24) — 2026 Synthetic Dataset, Resource-Level Anomaly Detection & Executive Overview Integration (V1)
- **Scope:** Generated and imported the 2026 synthetic AWS billing dataset (60,121 rows, Jan–Nov 2026, $872,552.78 USD), upgraded anomaly detection to resource-level 30-day baselines across all 8 services, aligned Alex Morgan's overall monthly budget to $95,000, created `API_INTEGRATION_MAP.md`, implemented centralized `apiClient.js` + `frontend/src/services/api/*`, and completed Group A Step 1 (Executive Overview integration).
- **Files Created/Modified:**
  - `API_INTEGRATION_MAP.md`: Complete 12-page frontend-to-backend mapping, auth specs, and gap analysis.
  - `frontend/src/services/apiClient.js`: Centralized fetch wrapper reading `VITE_API_BASE_URL` with JWT Bearer injection and 401 session cleanup.
  - `frontend/src/services/api/` (`overviewApi.js`, `authApi.js`, `costsApi.js`, `budgetsApi.js`, `anomaliesApi.js`, `reportsApi.js`): Domain API modules.
  - `frontend/src/services/costRepository.js`: Integrated `getOverviewSummary` and `triggerServiceScan` with `overviewApi.js`.
  - `frontend/src/pages/OverviewPage.jsx`: Added empty state, error propagation, November 2026 default, historical month selector, and `"SYNTHETIC DEMO DATA – Illustrative AWS billing data, January 2023 – November 2026."` banner.
  - `backend/src/modules/overview/overviewController.js`: Read-only on anomalies, 30s TTL cache + `Promise.all` optimization, updated `demoBanner` text.
  - `backend/src/modules/anomalies/anomalyController.js`: Resource-level 30-day baseline detection across all 8 services with `[resource:...]` deduplication.
  - `backend/data/mock-aws/synthetic/aws_cost_usage_2026.csv` & `DATASET_REPORT_2026.md`: 2026 synthetic dataset.
- **Endpoints Connected (Executive Overview):**
  - `GET /api/v1/overview` (default `2026-11`, historical `?month=YYYY-MM`)
  - `POST /api/v1/overview/scan`
- **Tests Performed:**
  - `npm run build` (frontend Vite build): Passed in < 1s with 0 errors.
  - `npm test` (backend suite): 17/17 tests passing (`api_endpoints.test.js`, `health.test.js`, `readiness_local.test.js`).
  - Live API verification: `GET /api/v1/overview?refresh=true` returns `2026-11` (`$88,335.93` spend, `$95,000.00` budget, `$6,664.07` remaining); `GET /api/v1/overview?month=2024-06` returns historical `June 2024` (`$58,964.93`).
- **Known Issues / Remaining Work:**
  - **Remaining Group A:** Cost Explorer (`/costs`), Budgets (`/budgets`).
  - **Remaining Group B:** Anomalies (`/anomalies`), Optimization (`/optimization`), Reports (`/reports`).
  - **Remaining Group C:** Integrations (`/integrations`), Notifications (`/notifications`), Settings (`/settings`) — backend routes are currently unmounted stubs.
  - **Remaining Group D:** Login (`/login`), Sign Up (`/signup`) route protection & auth redirects.

### 2026-11-23 (Session 23) — Migration 002, Full Dataset Ingestion, JWT Auth & Frontend Integration

- **Scope:** Applied Migration 002 to live Neon PostgreSQL; seeded dedicated demo user (`Alex Morgan`, `demo@cloudlens.local`) and `AWS Demo Account`; executed full streaming batch ingestion of all 66,427 synthetic billing records ($926,159.01 USD); implemented real bcrypt/JWT authentication and JWT middleware; implemented live analytical domain endpoints (`overview`, `costs`, `anomalies`, `budgets`, `recommendations`); wired frontend data repository and login/signup to the live backend.
- **Operations Executed:**
  - Applied `002_schema_simplification.sql` via `node backend/database/migrate.js` adding dataset columns and indexes while preserving all strict `NOT NULL` constraints.
  - Idempotently seeded demo user `Alex Morgan` (`demo@cloudlens.local`) with bcrypt-hashed password from `DEMO_USER_PASSWORD` and created linked `AWS Demo Account` (`123456789012`).
  - Streamed and ingested all 66,427 rows from `cloud_cost_usage.csv` into `cost_records` using deterministic row idempotency key `${fileHash}_${rowIndex}` in 75 seconds.
  - Verified total spend on Neon: exactly $926,159.01 USD across 8 AWS services (EBS $393.8k, EC2 $184.6k, SageMaker $110.5k, S3 $88.6k, CloudFront $60.4k, RDS $45.5k, Redshift $40.0k, Lambda $2.7k).
  - Built `authMiddleware.js` standardizing `req.user = { id: decoded.sub, email: decoded.email, role: decoded.role }`.
  - Wired live analytical endpoints: `/api/v1/auth/login`, `/api/v1/auth/register`, `/api/v1/auth/me`, `/api/v1/overview`, `/api/v1/costs`, `/api/v1/costs/trends`, `/api/v1/anomalies`, `/api/v1/budgets`, `/api/v1/recommendations`.
  - Updated `frontend/src/services/costRepository.js` to call the live backend REST endpoints with JWT Bearer tokens and graceful offline fallback.
  - Updated `LoginPage.jsx` with real backend login and a 1-click "Alex Morgan (Demo Account)" quick-fill button.
  - Updated `SignupPage.jsx` with real backend registration.
  - Added synthetic dataset transparency banner on the overview dashboard.
  - Passed 13/13 automated backend tests (`npm test`).
  - Passed frontend Vite production build (`npm run build` in 797ms, 0 errors).
- **Files Created/Modified:**
  - `backend/database/migrations/002_schema_simplification.sql`: Applied to Neon.
  - `backend/src/seeds/seedDemoUser.js`: Demo user & account seeder.
  - `backend/scripts/importFullDataset.js`: Ingestion runner.
  - `backend/src/middleware/authMiddleware.js`: Bearer token JWT verification.
  - `backend/src/modules/auth/authController.js` & `authRoutes.js`: User registration & login.
  - `backend/src/modules/overview/overviewController.js`: Live overview KPIs from PostgreSQL.
  - `backend/src/modules/costs/costController.js` & `costRoutes.js`: Filtered, paginated costs & trends.
  - `backend/src/modules/anomalies/anomalyController.js`: Real spend spike anomaly detection.
  - `backend/src/modules/budgets/budgetController.js`: Budgets with live utilization.
  - `backend/src/modules/recommendations/recommendationController.js`: EBS/EC2 optimization insights.
  - `backend/src/app.js`: Mounted all `/api/v1` domain routes.
  - `backend/tests/api_endpoints.test.js`: 8 end-to-end integration tests.
  - `frontend/src/services/costRepository.js`: Connected frontend to backend APIs with fallback.
  - `frontend/src/pages/LoginPage.jsx` & `SignupPage.jsx`: Live auth integration & demo quick-fill.
  - `frontend/src/pages/OverviewPage.jsx`: Demo transparency banner.
  - `PROJECT_LOG.md`: Documented Session 23.
- **Tests & Checks Run:**
  - `npm test`: 13/13 tests passed.
  - `npm run build`: Production bundle generated in 797ms with 0 errors.
  - Neon database audit query: 66,427 rows, 1 user, 1 cloud account, 1 billing import.
- **Next Steps:**
  - Ready for final review, presentation to user, and deployment preparation.

### 2026-11-30 (Session 25) — Group A, Phase 2: Cost Explorer & Budgets Integration + Audit

- **Scope:** Connected `CostExplorerPage.jsx` (`/costs`) and `BudgetsPage.jsx` (`/budgets`) to the live Express + Neon PostgreSQL backend via `apiClient.js`, `costsApi.js`, `budgetsApi.js`, and `costRepository.js`, with loading, empty, and error/retry states and stale-request protection.
- **Files Modified:**
  - `frontend/src/services/costRepository.js`: Replaced silent mock fallbacks for `getCosts` and `getBudgets` with centralized `costsApi.js` / `budgetsApi.js` calls preserving `{ data, pagination, summary }` and `{ budgets, month, summary }`; added `getCostTrends`, `getCostDimensions`, `createBudgetItem`, `updateBudgetItem`, and `deleteBudgetItem`.
  - `frontend/src/pages/CostExplorerPage.jsx`: Added Billing Period (`from`/`to`), Service, Region, Environment, and Team filters populated dynamically from `/api/v1/costs/dimensions` and `/api/v1/overview`; wired server-side pagination, backend `summary.totalAmount`, `/api/v1/costs/trends` chart, error banner with Retry, and stale-request guard (`requestIdRef`).
  - `frontend/src/pages/BudgetsPage.jsx`: Replaced hardcoded fallback math (`50000`, `42850.40`, `October 2026 Cycle`, `$1,714.00 / day`, `$47,600.00`) with backend `month`, `summary`, and budget policy fields; wired Create (`POST`), Edit (`PATCH`), and Delete (`DELETE`) to PostgreSQL with refresh-after-mutation, error/retry banner, and empty state.
  - `API_INTEGRATION_MAP.md`: Documented Cost Explorer and Budgets integration details and unsupported/non-persisted backend fields.
  - `PROJECT_LOG.md`: Recorded Session 24.
- **Tests & Checks Run:**
  - `npm --prefix frontend run build`: Vite production build succeeded in 793ms with 0 errors.
  - `npm --prefix backend test`: 18/18 tests passing (`api_endpoints.test.js`, `health.test.js`, `readiness_local.test.js`).
  - Live API verification against `http://127.0.0.1:5001/api/v1`:
    - `GET /costs/dimensions`: 8 services, 4 regions, 3 environments (`dev`, `prod`, `staging`), 5 teams.
    - `GET /costs?from=2026-11-01&to=2026-12-01`: 5,400 records (`$88,335.93`, 108 pages).
    - `GET /costs?from=2024-06-01&to=2024-07-01`: 3,903 records (`$58,964.93`, 79 pages).
    - `GET /costs?from=2026-11-01&to=2026-12-01&service=EC2&region=us-east-1&environment=prod&team=Engineering`: 145 records (`$2,031.38`).
    - `GET /costs/trends?from=2026-11-01&to=2026-12-01&granularity=daily`: 30 daily buckets (`2026-11-01` = `$2,680.07`).
    - `GET /budgets`: `month: "2026-11"`, 4 policies, `summary: { totalBudget: 143000, totalSpend: 88335.93 }`, overall cap `$95,000`, utilization `93%`, projected `$91,869.37`.
    - `POST` -> `PATCH` -> `DELETE` `/api/v1/budgets` lifecycle verified and temporary test budget deleted.
- **Known Limitations:**
  - Browser DevTools verification could not run in this environment because Chrome remote debugging (`DevToolsActivePort`) was not active.
  - Remaining pages: Group B (`Anomalies`, `Optimization`, `Reports`), Group C (`Integrations`, `Notifications`, `Settings`), Group D (`Login`, `Sign Up` route guards).

### 2026-11-30 (Session 26) — Groups B, C, D & Full Application Verification

- **Scope:** Completed autonomous integration of Group B (`Anomalies`, `Optimization`, `Reports`), Group C (`Integrations`, `Notifications`, `Settings`), and Group D (`Login`, `Sign Up`, `ProtectedRoute`, `AppSidebar` logout, `apiClient` 401 session expiry redirect), plus end-to-end verification across all 12 routes and Vite proxy.
- **Files Created/Modified:**
  - `backend/src/modules/providers/providerController.js` & `backend/src/app.js`: Wired `/api/v1/providers` to real Neon `cloud_accounts`, `billing_imports`, and `cost_records` stats (clearly labeled synthetic AWS dataset).
  - `frontend/src/services/api/providersApi.js` (created): Centralized `/providers` & `/providers/aws/sync` calls via `apiClient.js`.
  - `frontend/src/services/apiClient.js`: Added `cloudlens:auth-expired` event dispatch in `clearAuthSession()`.
  - `frontend/src/components/ProtectedRoute.jsx` (created) & `frontend/src/router.jsx`: Protected all 9 dashboard routes with JWT check and 401 expiry redirect.
  - `frontend/src/components/AppSidebar.jsx`: Added Sign Out button calling `/api/v1/auth/logout` and clearing session.
  - `frontend/src/services/costRepository.js`: Integrated `getAnomalies`, `triggerAnomalyScan`, `updateAnomalyStatus`, `getOptimizationRecommendations`, `getReportData` (live `/overview` + `/costs/dimensions` + `/costs` team attribution), `getIntegrations`, `triggerAwsSync`, `getNotificationsFeed`, and `getUserProfile`.
  - `frontend/src/pages/AnomaliesPage.jsx`, `OptimizationPage.jsx`, `ReportsPage.jsx`: Connected to live backend endpoints, added `Run Anomaly Scan`, billing month selector on Reports, CSV exports, error/retry banners, and stale-request guards.
  - `frontend/src/pages/IntegrationsPage.jsx`, `NotificationsPage.jsx`, `SettingsPage.jsx`: Replaced hardcoded mock fixtures with live Neon `billing_imports` / derived alerts / `/api/v1/auth/me` profile, with `localStorage` persistence for notification read/dismiss and local preferences.
  - `frontend/src/pages/LoginPage.jsx` & `SignupPage.jsx`: Migrated to `authApi.js` (`apiClient.js`) with post-login redirect.
  - `API_INTEGRATION_MAP.md`, `PROJECT_LOG.md`, `docs/PROJECT_LOG.md`: Updated with complete Group A–D status and documented boundaries.
- **Tests & Checks Run:**
  - `npm --prefix frontend run build`: Passed in 820ms (1,996 modules transformed, 0 errors).
  - `npm --prefix backend test`: 18/18 tests passing (`api_endpoints.test.js`, `health.test.js`, `readiness_local.test.js`).
  - Live Vite Proxy (`http://127.0.0.1:5173/api/v1`) & 12-route verification:
    - All 12 SPA routes (`/`, `/login`, `/signup`, `/overview`, `/costs`, `/budgets`, `/anomalies`, `/optimization`, `/reports`, `/integrations`, `/notifications`, `/settings`) returned HTTP 200.
    - `GET /auth/me`, `GET /overview`, `GET /costs`, `GET /costs/dimensions`, `GET/POST/PATCH/DELETE /budgets`, `GET /anomalies` + `POST /anomalies/scan`, `GET /recommendations`, `GET /providers` (`126,548` rows, `2` imports) + `POST /providers/aws/sync`, and `POST /auth/logout` all returned HTTP 200 with expected Neon data.
- **Known Limitations:**
  - Browser DevTools UI inspection remains unavailable in this environment (`DevToolsActivePort` / Playwright not present).
  - Server-side persistence does not exist for recommendation status changes, notification read/dismiss state, or user settings preferences (stored in `localStorage` / UI state).






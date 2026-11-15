# CloudLens Frontend

React + Vite frontend for CloudLens cloud cost intelligence and FinOps platform.

Built with **React 19**, **Vite**, **Tailwind CSS**, and **Lucide React** according to `docs/AGENTS.md` and `docs/LLD.md`.

---

## Getting Started

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Run Development Server
```bash
npm run dev
```
The application will be available at `http://localhost:5173`.

### 3. Build for Production
```bash
npm run build
```

### 4. Preview Production Build
```bash
npm run preview
```

---

## Directory Structure
```text
frontend/
├── src/
│   ├── components/      # Shared presentation UI and section components
│   ├── mocks/           # Isolated realistic mock datasets (AWS costs, budgets, etc.)
│   ├── pages/           # Route-level pages (Landing, Login, Dashboard, etc.)
│   ├── services/        # Repository abstraction layer (costRepository, etc.)
│   ├── styles/          # Tailwind CSS & global stylesheets
│   ├── utils/           # Formatting utilities (currency, dates)
│   ├── App.jsx          # App root component
│   ├── router.jsx       # React Router route definitions
│   └── main.jsx         # Vite entry point
├── index.html           # HTML template
├── vite.config.js       # Vite configuration
└── package.json
```

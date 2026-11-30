import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import OverviewPage from './pages/OverviewPage.jsx';
import CostExplorerPage from './pages/CostExplorerPage.jsx';
import BudgetsPage from './pages/BudgetsPage.jsx';
import AnomaliesPage from './pages/AnomaliesPage.jsx';
import OptimizationPage from './pages/OptimizationPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import IntegrationsPage from './pages/IntegrationsPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';


export default function AppRouter() {
  return (
    <Routes>
      {/* Primary Page 1: Landing Page */}
      <Route path="/" element={<LandingPage />} />

      {/* Primary Pages 2 & 3: User Authentication (Pair 1 Ownership) */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      {/* Primary Page 4: Executive Overview Dashboard */}
      <Route path="/overview" element={<ProtectedRoute><OverviewPage /></ProtectedRoute>} />
      <Route path="/dashboard" element={<Navigate to="/overview" replace />} />

      {/* Primary Pages 5, 6, 7: Core FinOps Capabilities */}
      <Route path="/costs" element={<ProtectedRoute><CostExplorerPage /></ProtectedRoute>} />
      <Route path="/cost-explorer" element={<Navigate to="/costs" replace />} />
      <Route path="/budgets" element={<ProtectedRoute><BudgetsPage /></ProtectedRoute>} />
      <Route path="/anomalies" element={<ProtectedRoute><AnomaliesPage /></ProtectedRoute>} />

      {/* Primary Pages 8–12: Pair 2 Ownership */}
      <Route path="/optimization" element={<ProtectedRoute><OptimizationPage /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute><ReportsPage /></ProtectedRoute>} />
      <Route path="/integrations" element={<ProtectedRoute><IntegrationsPage /></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

      {/* Catch-all Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

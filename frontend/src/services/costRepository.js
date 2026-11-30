import {
  MOCK_COST_RECORDS,
  MOCK_OVERVIEW_KPIS,
  MOCK_BUDGETS,
  MOCK_ANOMALIES,
  MOCK_OPTIMIZATION_RECOMMENDATIONS,
  MOCK_REPORTS
} from '../mocks/costData.js';
import { fetchOverview, scanOverviewServices } from './api/overviewApi.js';
import { fetchCosts, fetchCostTrends, fetchCostDimensions } from './api/costsApi.js';
import { fetchBudgets, createBudget, updateBudget, deleteBudget } from './api/budgetsApi.js';
import { fetchAnomalies, scanAnomalies, patchAnomalyStatus } from './api/anomaliesApi.js';
import { fetchRecommendations } from './api/reportsApi.js';
import { fetchProviders, syncAwsProvider } from './api/providersApi.js';
import { fetchCurrentUser } from './api/authApi.js';

const API_BASE = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || '/api/v1';

function getHeaders() {
  const token = localStorage.getItem('cloudlens_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

/**
 * Fetches executive overview telemetry via centralized overviewApi.
 * Normalizes response for OverviewPage and preserves error propagation for error state.
 */
export async function getOverviewSummary(month = null, options = {}) {
  const data = await fetchOverview(month, options);
  return {
    currency: data.currency || 'USD',
    selectedMonth: data.selectedMonth || null,
    availableMonths: Array.isArray(data.availableMonths) ? data.availableMonths : [],
    periodLabel: data.periodLabel || 'November 2026',
    totalSpend: Number(data.totalSpend ?? 0),
    previousPeriodSpend: Number(data.previousPeriodSpend ?? 0),
    percentageChange: Number(data.percentageChange ?? 0),
    monthlyBudget: Number(data.monthlyBudget ?? 95000),
    fundsRemaining: Number(data.fundsRemaining ?? 0),
    budgetUtilization: Number(data.budgetUtilization ?? 0),
    activeServicesCount: Number(data.activeServicesCount ?? 0),
    activeAnomaliesCount: Number(data.activeAnomaliesCount ?? 0),
    uninvestigatedAnomaliesCount: Number(data.uninvestigatedAnomaliesCount ?? 0),
    potentialSavings: Number(data.potentialSavings ?? 0),
    forecastEstimate: Number(data.forecastEstimate ?? 0),
    topServices: Array.isArray(data.topServices) ? data.topServices : [],
    serviceMonitors: Array.isArray(data.serviceMonitors) ? data.serviceMonitors : [],
    dailyTrend: Array.isArray(data.dailyTrend) ? data.dailyTrend : [],
    account: data.account || { accountId: '123456789012', accountName: 'AWS Demo Account', isDemo: true },
    isDemo: Boolean(data.isDemo),
    demoBanner: data.demoBanner || null,
    lastCheckedAt: data.lastCheckedAt || new Date().toISOString(),
    meta: data.meta || { lifetimeSpend: 0, totalRecords: 0 },
    isEmpty: Number(data.meta?.totalRecords ?? 0) === 0 && Number(data.totalSpend ?? 0) === 0,
    isLive: true
  };
}

/**
 * Triggers an on-demand monitoring scan of the user's web services on the backend.
 */
export async function triggerServiceScan() {
  return scanOverviewServices();
}

/**
 * Fetches cost records with filters, pagination, and backend-computed summary.
 * Propagates errors so CostExplorerPage can render an explicit error/retry state.
 */
export async function getCosts(filters = {}) {
  const body = await fetchCosts({
    from: filters.from,
    to: filters.to,
    service: filters.service,
    region: filters.region,
    environment: filters.environment,
    team: filters.team,
    page: filters.page || 1,
    limit: filters.limit || 50
  });

  const data = Array.isArray(body.data) ? body.data : [];
  const pagination = body.pagination || {
    page: Number(filters.page || 1),
    limit: Number(filters.limit || 50),
    total: data.length,
    totalPages: data.length > 0 ? 1 : 0
  };
  const summary = body.summary || {
    totalAmount: 0,
    currency: 'USD'
  };

  return { data, pagination, summary };
}

/**
 * Fetches time-series spend trends (daily or monthly) from the backend.
 */
export async function getCostTrends(filters = {}) {
  const body = await fetchCostTrends({
    from: filters.from,
    to: filters.to,
    granularity: filters.granularity || 'daily'
  });

  return {
    currency: body.currency || 'USD',
    granularity: body.granularity || filters.granularity || 'daily',
    trends: Array.isArray(body.trends) ? body.trends : []
  };
}

/**
 * Fetches available filter dimensions (services, regions, environments, teams).
 */
export async function getCostDimensions() {
  const body = await fetchCostDimensions();
  return {
    services: Array.isArray(body.services) ? body.services : [],
    regions: Array.isArray(body.regions) ? body.regions : [],
    environments: Array.isArray(body.environments) ? body.environments : [],
    teams: Array.isArray(body.teams) ? body.teams : []
  };
}

/**
 * Fetches budgets with live spending and summary from Neon PostgreSQL.
 * Propagates errors so BudgetsPage can render an explicit error/retry state.
 */
export async function getBudgets() {
  const body = await fetchBudgets();
  return {
    budgets: Array.isArray(body.data) ? body.data : [],
    month: body.month || null,
    summary: body.summary || { totalBudget: 0, totalSpend: 0 }
  };
}

/**
 * Creates a new budget policy in PostgreSQL.
 */
export async function createBudgetItem(payload) {
  return createBudget(payload);
}

/**
 * Updates an existing budget policy in PostgreSQL.
 */
export async function updateBudgetItem(id, payload) {
  return updateBudget(id, payload);
}

/**
 * Deletes an existing budget policy from PostgreSQL.
 */
export async function deleteBudgetItem(id) {
  return deleteBudget(id);
}

/**
 * Fetches detected cost anomalies from Neon PostgreSQL.
 * Propagates errors so AnomaliesPage can render an explicit error/retry state.
 */
export async function getAnomalies(filters = {}) {
  const body = await fetchAnomalies(filters);
  return Array.isArray(body.data) ? body.data : [];
}

/**
 * Triggers a resource-level 30-day baseline anomaly scan on the backend.
 */
export async function triggerAnomalyScan() {
  return scanAnomalies();
}

/**
 * Persists anomaly status change to the backend PostgreSQL database.
 */
export async function updateAnomalyStatus(id, status) {
  return patchAnomalyStatus(id, status);
}

/**
 * Fetches dynamic cost optimization recommendations computed from Neon PostgreSQL.
 * Propagates errors so OptimizationPage can render an explicit error/retry state.
 */
export async function getOptimizationRecommendations(filters = {}) {
  const body = await fetchRecommendations(filters);
  return Array.isArray(body.data) ? body.data : [];
}

/**
 * Composes live billing reports from existing backend overview and cost endpoints.
 * Propagates errors so ReportsPage can render an explicit error/retry state.
 */
export async function getReportData(type = 'executiveSummary', month = null) {
  const overview = await fetchOverview(month);

  if (type === 'executiveSummary') {
    return {
      period: overview.periodLabel || 'November 2026',
      selectedMonth: overview.selectedMonth || month || null,
      availableMonths: Array.isArray(overview.availableMonths) ? overview.availableMonths : [],
      totalSpend: Number(overview.totalSpend ?? 0),
      previousPeriodSpend: Number(overview.previousPeriodSpend ?? 0),
      percentageChange: Number(overview.percentageChange ?? 0),
      monthlyBudget: Number(overview.monthlyBudget ?? 0),
      budgetUtilization: Number(overview.budgetUtilization ?? 0),
      forecastEndOfMonth: Number(overview.forecastEstimate ?? 0),
      topServices: Array.isArray(overview.topServices) ? overview.topServices : []
    };
  }

  if (type === 'serviceBreakdown') {
    const monitors = Array.isArray(overview.serviceMonitors) ? overview.serviceMonitors : [];
    return monitors.map((s) => ({
      service: s.service,
      region: 'All Regions',
      environment: 'All',
      spend: Number(s.spend ?? 0),
      lineItems: Number(s.recordCount ?? 0),
      percentage: Number(s.percentage ?? 0),
      change: 'N/A'
    }));
  }

  if (type === 'teamAllocation') {
    const targetMonth = overview.selectedMonth || month;
    let from;
    let to;
    if (targetMonth) {
      const [y, m] = targetMonth.split('-').map(Number);
      if (y && m) {
        from = `${y}-${String(m).padStart(2, '0')}-01`;
        to = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
      }
    }

    const dims = await fetchCostDimensions();
    const teams = Array.isArray(dims.teams) ? dims.teams : [];
    const teamResults = await Promise.all(
      teams.map((team) =>
        fetchCosts({ from, to, team, page: 1, limit: 1 }).then((res) => ({
          team,
          spend: Number(res.summary?.totalAmount ?? 0),
          records: Number(res.pagination?.total ?? 0)
        }))
      )
    );

    const totalTeamSpend = teamResults.reduce((acc, t) => acc + t.spend, 0);
    return teamResults
      .sort((a, b) => b.spend - a.spend)
      .map((t) => ({
        team: t.team,
        costCenter: t.team,
        headcount: t.records,
        primaryService: 'All AWS Services',
        spend: t.spend,
        percentage: totalTeamSpend > 0 ? Math.round((t.spend / totalTeamSpend) * 1000) / 10 : 0
      }));
  }

  if (type === 'dailyTrend') {
    const trend = Array.isArray(overview.dailyTrend) ? overview.dailyTrend : [];
    return {
      periodLabel: overview.periodLabel || 'November 2026',
      dailyBudget: trend[0]?.budgetDaily || Math.round(Number(overview.monthlyBudget || 0) / 30),
      days: trend
    };
  }

  return overview;
}

/**
 * Fetches connected cloud provider accounts and real billing import history from Neon PostgreSQL.
 */
export async function getIntegrations() {
  const body = await fetchProviders();
  const primary = body.providers?.[0] || {};
  const imports = Array.isArray(body.imports) ? body.imports : [];

  return {
    provider: primary.code || 'aws',
    status: primary.status || 'connected',
    accountId: primary.accountId || '123456789012',
    accountName: primary.accountName || 'AWS Demo Account',
    dataSource: primary.name || 'Amazon Web Services (Synthetic Dataset)',
    lastSync: primary.lastSyncAt
      ? new Date(primary.lastSyncAt).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'
      : 'Live (Neon PostgreSQL)',
    recordsIngested: Number(primary.recordCount ?? 0),
    dateRange: primary.dateRange || { from: null, to: null },
    activeAccounts: Array.isArray(body.providers) ? body.providers.length : 1,
    isDemo: Boolean(primary.isDemo ?? true),
    imports
  };
}

/**
 * Triggers a demo dataset sync check via /api/v1/providers/aws/sync.
 */
export async function triggerAwsSync() {
  return syncAwsProvider();
}

/**
 * Composes live notifications from Neon PostgreSQL anomalies, budgets, and billing imports.
 */
export async function getNotificationsFeed() {
  const [anomaliesRes, budgetsRes, providersRes] = await Promise.all([
    fetchAnomalies({}),
    fetchBudgets(),
    fetchProviders()
  ]);

  const items = [];

  const anomalies = Array.isArray(anomaliesRes.data) ? anomaliesRes.data : [];
  for (const a of anomalies.slice(0, 10)) {
    items.push({
      id: `anom_${a.id}`,
      type: 'anomaly',
      severity: a.severity || 'high',
      title: `${a.service} Anomaly: ${a.title || a.ruleId}`,
      desc: `${a.resourceId || a.region} — +$${Number(a.surgeAmount || 0).toFixed(2)} above baseline on ${a.usageDate}.`,
      time: a.usageDate || 'Recent',
      read: a.status === 'resolved' || a.status === 'ignored',
      link: '/anomalies'
    });
  }

  const budgets = Array.isArray(budgetsRes.data) ? budgetsRes.data : [];
  for (const b of budgets) {
    if (b.status === 'critical' || b.status === 'warning') {
      items.push({
        id: `bud_${b.id}`,
        type: 'budget',
        severity: b.status === 'critical' ? 'critical' : 'warning',
        title: `Budget ${b.status === 'critical' ? 'Breached' : 'Warning'}: ${b.name}`,
        desc: `${b.utilization}% utilized ($${Number(b.currentSpend || 0).toLocaleString()} of $${Number(b.cap || 0).toLocaleString()}).`,
        time: b.lastUpdated || 'Active Cycle',
        read: false,
        link: '/budgets'
      });
    }
  }

  const imports = Array.isArray(providersRes.imports) ? providersRes.imports : [];
  for (const imp of imports) {
    items.push({
      id: `sync_${imp.id}`,
      type: 'sync',
      severity: imp.status === 'failed' ? 'error' : 'info',
      title: `Billing Import: ${imp.fileName}`,
      desc: `${Number(imp.records || 0).toLocaleString()} synthetic AWS records ingested into Neon PostgreSQL.`,
      time: imp.timestamp || 'Completed',
      read: true,
      link: '/integrations'
    });
  }

  return items;
}

/**
 * Fetches authenticated user profile and linked accounts from /api/v1/auth/me.
 */
export async function getUserProfile() {
  return fetchCurrentUser();
}

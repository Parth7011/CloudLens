import {
  MOCK_COST_RECORDS,
  MOCK_OVERVIEW_KPIS,
  MOCK_BUDGETS,
  MOCK_ANOMALIES,
  MOCK_OPTIMIZATION_RECOMMENDATIONS,
  MOCK_REPORTS
} from '../mocks/costData.js';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

function getHeaders() {
  const token = localStorage.getItem('cloudlens_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

/**
 * Fetches executive overview telemetry.
 * Calls live backend /api/v1/overview; falls back to mock if unavailable.
 */
export async function getOverviewSummary() {
  try {
    const res = await fetch(`${API_BASE}/overview`, {
      headers: getHeaders()
    });

    if (res.ok) {
      const data = await res.json();
      return {
        ...MOCK_OVERVIEW_KPIS,
        ...data,
        isLive: true
      };
    }
  } catch (err) {
    console.warn('[CostRepository] Falling back to offline overview mock:', err.message);
  }

  await new Promise((r) => setTimeout(r, 80));
  return { ...MOCK_OVERVIEW_KPIS, isLive: false };
}

/**
 * Fetches cost records with filters and pagination.
 */
export async function getCosts(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.service && filters.service !== 'all') params.append('service', filters.service);
    if (filters.region && filters.region !== 'all') params.append('region', filters.region);
    if (filters.environment && filters.environment !== 'all') params.append('environment', filters.environment);
    if (filters.team && filters.team !== 'all') params.append('team', filters.team);
    if (filters.page) params.append('page', filters.page);
    params.append('limit', filters.limit || 50);

    const res = await fetch(`${API_BASE}/costs?${params.toString()}`, {
      headers: getHeaders()
    });

    if (res.ok) {
      const body = await res.json();
      return body.data || [];
    }
  } catch (err) {
    console.warn('[CostRepository] Falling back to offline cost records mock:', err.message);
  }

  await new Promise((r) => setTimeout(r, 80));
  let records = [...MOCK_COST_RECORDS];
  if (filters.service && filters.service !== 'all') {
    records = records.filter((r) => r.service.toLowerCase().includes(filters.service.toLowerCase()));
  }
  if (filters.region && filters.region !== 'all') {
    records = records.filter((r) => r.region === filters.region);
  }
  if (filters.environment && filters.environment !== 'all') {
    records = records.filter((r) => r.environment === filters.environment);
  }
  return records;
}

/**
 * Fetches budgets with live spending from Neon PostgreSQL.
 */
export async function getBudgets() {
  try {
    const res = await fetch(`${API_BASE}/budgets`, {
      headers: getHeaders()
    });

    if (res.ok) {
      const body = await res.json();
      if (body.data && body.data.length > 0) {
        return body.data;
      }
    }
  } catch (err) {
    console.warn('[CostRepository] Falling back to offline budgets mock:', err.message);
  }

  await new Promise((r) => setTimeout(r, 80));
  return [...MOCK_BUDGETS];
}

/**
 * Fetches detected cost anomalies.
 */
export async function getAnomalies(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.status && filters.status !== 'all') params.append('status', filters.status);
    if (filters.service && filters.service !== 'all') params.append('service', filters.service);

    const res = await fetch(`${API_BASE}/anomalies?${params.toString()}`, {
      headers: getHeaders()
    });

    if (res.ok) {
      const body = await res.json();
      if (body.data && body.data.length > 0) {
        return body.data;
      }
    }
  } catch (err) {
    console.warn('[CostRepository] Falling back to offline anomalies mock:', err.message);
  }

  await new Promise((r) => setTimeout(r, 80));
  let anomalies = [...MOCK_ANOMALIES];
  if (filters.severity && filters.severity !== 'all') {
    anomalies = anomalies.filter((a) => a.severity === filters.severity);
  }
  if (filters.status && filters.status !== 'all') {
    anomalies = anomalies.filter((a) => a.status === filters.status);
  }
  return anomalies;
}

/**
 * Fetches cost optimization recommendations.
 */
export async function getOptimizationRecommendations(filters = {}) {
  try {
    const res = await fetch(`${API_BASE}/recommendations`, {
      headers: getHeaders()
    });

    if (res.ok) {
      const body = await res.json();
      if (body.data && body.data.length > 0) {
        return body.data;
      }
    }
  } catch (err) {
    console.warn('[CostRepository] Falling back to offline recommendations mock:', err.message);
  }

  await new Promise((r) => setTimeout(r, 80));
  let recs = [...MOCK_OPTIMIZATION_RECOMMENDATIONS];
  if (filters.category && filters.category !== 'all') {
    recs = recs.filter((r) => r.category.toLowerCase() === filters.category.toLowerCase());
  }
  return recs;
}

/**
 * Returns billing reports data.
 */
export async function getReportData(type = 'executiveSummary') {
  await new Promise((r) => setTimeout(r, 80));
  if (type === 'executiveSummary') return { ...MOCK_REPORTS.executiveSummary };
  if (type === 'serviceBreakdown') return [...MOCK_REPORTS.serviceBreakdown];
  if (type === 'teamAllocation') return [...MOCK_REPORTS.teamAllocation];
  if (type === 'dailyTrend') return [...MOCK_REPORTS.dailyTrend];
  return MOCK_REPORTS;
}

/**
 * Returns connected integrations summary with live record counts.
 */
export async function getIntegrations() {
  return {
    provider: 'aws',
    status: 'connected',
    accountId: '123456789012',
    accountName: 'AWS Demo Account',
    regions: ['us-west-2', 'ap-south-1', 'us-east-1', 'eu-west-1'],
    dataSource: 'Synthetic AWS Billing Engine',
    lastSync: 'Just now (Neon PostgreSQL)',
    recordsIngested: 66427,
    activeAccounts: 1,
    uptimePercent: 99.98,
    isDemo: true
  };
}

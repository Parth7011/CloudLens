import { apiClient } from '../apiClient.js';

export function fetchCosts(filters = {}) {
  return apiClient.get('/costs', {
    params: {
      from: filters.from,
      to: filters.to,
      service: filters.service,
      region: filters.region,
      environment: filters.environment,
      team: filters.team,
      page: filters.page || 1,
      limit: filters.limit || 50
    }
  });
}

export function fetchCostTrends(filters = {}) {
  return apiClient.get('/costs/trends', {
    params: {
      from: filters.from,
      to: filters.to,
      granularity: filters.granularity || 'monthly'
    }
  });
}

export function fetchCostDimensions() {
  return apiClient.get('/costs/dimensions');
}

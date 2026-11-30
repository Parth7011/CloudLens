import { apiClient } from '../apiClient.js';

export function fetchOverview(month = null, options = {}) {
  return apiClient.get('/overview', {
    params: {
      month: month || undefined,
      refresh: options.refresh ? 'true' : undefined
    }
  });
}

export function scanOverviewServices() {
  return apiClient.post('/overview/scan', {});
}

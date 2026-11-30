import { apiClient } from '../apiClient.js';

export function fetchAnomalies(filters = {}) {
  return apiClient.get('/anomalies', {
    params: {
      status: filters.status,
      service: filters.service,
      severity: filters.severity,
      refresh: filters.refresh ? 'true' : undefined
    }
  });
}

export function scanAnomalies() {
  return apiClient.post('/anomalies/scan', {});
}

export function patchAnomalyStatus(id, status) {
  return apiClient.patch(`/anomalies/${encodeURIComponent(id)}`, { status });
}

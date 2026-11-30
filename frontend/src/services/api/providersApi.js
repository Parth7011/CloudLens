import { apiClient } from '../apiClient.js';

export function fetchProviders() {
  return apiClient.get('/providers');
}

export function syncAwsProvider() {
  return apiClient.post('/providers/aws/sync', {});
}

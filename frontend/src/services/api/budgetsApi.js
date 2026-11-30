import { apiClient } from '../apiClient.js';

export function fetchBudgets() {
  return apiClient.get('/budgets');
}

export function createBudget(payload) {
  return apiClient.post('/budgets', payload);
}

export function updateBudget(id, payload) {
  return apiClient.patch(`/budgets/${encodeURIComponent(id)}`, payload);
}

export function deleteBudget(id) {
  return apiClient.delete(`/budgets/${encodeURIComponent(id)}`);
}

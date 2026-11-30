import { apiClient } from '../apiClient.js';

export function fetchRecommendations(filters = {}) {
  return apiClient.get('/recommendations', {
    params: {
      category: filters.category,
      impact: filters.impact,
      status: filters.status
    }
  });
}

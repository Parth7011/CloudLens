import { apiClient } from '../apiClient.js';

export function loginUser(email, password) {
  return apiClient.post('/auth/login', { email, password });
}

export function registerUser(email, password, displayName) {
  return apiClient.post('/auth/register', { email, password, displayName });
}

export function fetchCurrentUser() {
  return apiClient.get('/auth/me');
}

export function logoutUser() {
  return apiClient.post('/auth/logout', {});
}

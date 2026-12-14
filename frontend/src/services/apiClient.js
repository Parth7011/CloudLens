import { API_BASE_URL as RENDER_API_BASE_URL } from '../config/url.js';

function resolveApiBaseUrl() {
  const configured = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || '').trim();

  // In production builds (e.g., Vercel), a relative "/api/v1" has no Vite proxy
  // and hits Vercel's SPA rewrite to /index.html (returning 405 on POST).
  if (!configured || (!import.meta.env.DEV && configured.startsWith('/'))) {
    return RENDER_API_BASE_URL;
  }

  const trimmed = configured.replace(/\/+$/, '');
  if (trimmed.startsWith('http') && !trimmed.endsWith('/api/v1')) {
    return `${trimmed}/api/v1`;
  }

  return trimmed;
}

const API_BASE_URL = resolveApiBaseUrl();

export class ApiError extends Error {
  constructor(message, status, code = 'API_ERROR', data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

export function getAuthToken() {
  try {
    return localStorage.getItem('cloudlens_token');
  } catch {
    return null;
  }
}

export function clearAuthSession() {
  try {
    localStorage.removeItem('cloudlens_token');
    localStorage.removeItem('cloudlens_user');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('cloudlens:auth-expired'));
    }
  } catch {
    // ignore storage errors
  }
}

async function request(method, path, { body = null, params = null, headers = {}, signal = null } = {}) {
  let url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  if (params) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'all') {
        qs.append(key, String(val));
      }
    });
    const qsStr = qs.toString();
    if (qsStr) {
      url += `${url.includes('?') ? '&' : '?'}${qsStr}`;
    }
  }

  const token = getAuthToken();
  const requestHeaders = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers
  };

  const response = await fetch(url, {
    method,
    headers: requestHeaders,
    body: body !== null ? JSON.stringify(body) : undefined,
    signal
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && token) {
      clearAuthSession();
    }
    const errMsg =
      payload?.error?.message ||
      payload?.message ||
      `Request failed with status ${response.status}`;
    const errCode = payload?.error?.code || 'HTTP_ERROR';
    throw new ApiError(errMsg, response.status, errCode, payload);
  }

  return payload;
}

export const apiClient = {
  baseUrl: API_BASE_URL,
  get: (path, options) => request('GET', path, options),
  post: (path, body, options) => request('POST', path, { ...options, body }),
  put: (path, body, options) => request('PUT', path, { ...options, body }),
  patch: (path, body, options) => request('PATCH', path, { ...options, body }),
  delete: (path, options) => request('DELETE', path, options)
};

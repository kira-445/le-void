import { API_BASE } from './client.js';

const ADMIN_TOKEN_KEY = 'levoid_admin_token';

export const getAdminToken = () => {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
};

export const setAdminToken = (token) => {
  try {
    if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
    else localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
};

export async function adminRequest(endpoint, options = {}) {
  const token = getAdminToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const config = {
    method: options.method || 'GET',
    headers,
    ...(options.body !== undefined
      ? { body: isFormData ? options.body : JSON.stringify(options.body) }
      : {}),
  };

  const response = await fetch(`${API_BASE}${endpoint}`, config);
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message = data?.message || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const adminApi = {
  get: (endpoint) => adminRequest(endpoint, { method: 'GET' }),
  post: (endpoint, body) => adminRequest(endpoint, { method: 'POST', body }),
  put: (endpoint, body) => adminRequest(endpoint, { method: 'PUT', body }),
  delete: (endpoint) => adminRequest(endpoint, { method: 'DELETE' }),
  upload: (endpoint, formData) => adminRequest(endpoint, { method: 'POST', body: formData }),
};

export default adminApi;

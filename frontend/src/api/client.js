// Central API client. The backend base URL comes from the Vite environment
// variable VITE_API_URL (see .env.example), with a local default.
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(
  /\/$/,
  ''
);

// Error type that keeps the HTTP status so pages can react to 401/409 etc.
export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

/**
 * Calls the MediSlot API with fetch.
 * - Sends JSON bodies and the "Authorization: Bearer <token>" header.
 * - Throws ApiError with the server's message on any non-2xx response.
 * - With { includeHeaders: true } returns { data, headers } instead of data.
 */
export async function apiRequest(path, { method = 'GET', body, token, includeHeaders = false } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the MediSlot server. Please make sure the backend is running.', 0);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(data.message || `Request failed (${response.status})`, response.status, data);
  }

  return includeHeaders ? { data, headers: response.headers } : data;
}

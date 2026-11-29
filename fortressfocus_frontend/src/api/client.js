// Thin fetch wrapper for the Spring Boot backend.
// Calls go to /api, which vite.config.js proxies to http://localhost:8080 in development,
// so the browser sees a single origin (no CORS, session cookies just work).

const BASE = import.meta.env?.VITE_API_BASE ?? '/api';

/** Error thrown for any failed API call. status 0 means the server could not be reached. */
export class ApiError extends Error {
  constructor(status, message, fieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors; // e.g. { email: 'Already registered' }
  }
}

/** Fallback message when the server sends no readable one. */
function defaultMessage(status) {
  if (status === 400) return 'Please check the highlighted fields.';
  if (status === 401) return 'You need to sign in.';
  if (status === 409) return 'That account already exists.';
  if (status >= 500) return 'Something went wrong on the server. Please try again.';
  return 'Something went wrong. Please try again.';
}

/** Parses a JSON body, returning null when there is none (e.g. 204). */
async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/** Sends a JSON request and returns the parsed JSON, or throws an ApiError. */
export async function apiRequest(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin', // sends the session cookie
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Is the backend running?');
  }

  const data = await readJson(response);
  if (!response.ok) {
    throw new ApiError(response.status, data?.message || defaultMessage(response.status), data?.fieldErrors || {});
  }
  return data;
}

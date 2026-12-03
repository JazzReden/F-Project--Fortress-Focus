import { apiRequest, ApiError } from './client';

// Auth calls. With VITE_MOCK_AUTH=true they run locally against a demo user,
// so the screens work before the backend endpoints exist.
const MOCK_AUTH = import.meta.env?.VITE_MOCK_AUTH === 'true';

/** Converts the backend User JSON (materials nested inside) into the shape the UI uses. */
function mapUser(raw) {
  const m = raw.materials || {};
  return {
    id: raw.userId,
    username: raw.username,
    email: raw.email,
    coins: m.coins ?? 0,
    diamonds: m.diamonds ?? 0,
    stone: m.stone ?? 0,
    wood: m.wood ?? 0,
    knowledge: m.knowledge ?? 0,
    xp: raw.xp ?? 0,
  };
}

/** Demo user used only in mock mode. */
function mockUser(email, username = 'Adventurer') {
  return { id: 0, username, email, coins: 500, diamonds: 50, stone: 200, wood: 200, knowledge: 128, xp: 0 };
}

/** Creates an account and returns the new user. Does not sign in. */
export async function registerUser({ username, email, password }) {
  if (MOCK_AUTH) {
    // Demo of the "already registered" error state.
    if (email === 'taken@example.com') {
      throw new ApiError(409, 'That email is already registered.', { email: 'That email is already registered.' });
    }
    return mockUser(email, username);
  }
  const raw = await apiRequest('/auth/register', { method: 'POST', body: { username, email, password } });
  return mapUser(raw);
}

/** Signs in and returns the user. A 401 becomes a friendly message. */
export async function loginUser({ email, password, rememberMe }) {
  if (MOCK_AUTH) return mockUser(email);
  try {
    const raw = await apiRequest('/auth/login', { method: 'POST', body: { email, password, rememberMe } });
    return mapUser(raw);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      throw new ApiError(401, 'Incorrect email or password.');
    }
    throw err;
  }
}

/** Ends the server session. */
export async function logoutUser() {
  if (MOCK_AUTH) return;
  await apiRequest('/auth/logout', { method: 'POST' });
}

/** Returns the signed-in user from the session cookie, or null if nobody is signed in. */
export async function fetchCurrentUser() {
  if (MOCK_AUTH) return null;
  try {
    return mapUser(await apiRequest('/auth/me'));
  } catch (err) {
    if (err instanceof ApiError) return null;
    throw err;
  }
}

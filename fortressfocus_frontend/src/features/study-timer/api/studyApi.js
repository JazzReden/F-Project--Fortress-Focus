// Holds all fetch calls to the Study Timer backend API, using VITE_API_URL when configured.

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

// TODO: replace with the logged-in user's id from the token once sign in is merged.
export const CURRENT_USER_ID = 1;

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (data && data.message) ||
      (response.status === 401
        ? 'Please sign in first to use the Study Timer.'
        : 'Something went wrong talking to the server.');
    throw new Error(message);
  }

  return data;
}

function normalizeSubject(subject) {
  return {
    id: subject.subjectId,
    name: subject.name,
  };
}

export async function fetchSubjects() {
  const list = await request(`/api/subjects?userId=${CURRENT_USER_ID}`);
  return (list || []).map(normalizeSubject);
}

export async function createSubject(name) {
  const created = await request('/api/subjects', {
    method: 'POST',
    body: JSON.stringify({ userId: CURRENT_USER_ID, name }),
  });
  return normalizeSubject(created);
}

export async function renameSubject(subjectId, name) {
  const updated = await request(`/api/subjects/${subjectId}`, {
    method: 'PUT',
    body: JSON.stringify({ userId: CURRENT_USER_ID, name }),
  });
  return normalizeSubject(updated);
}

export async function removeSubject(subjectId) {
  await request(`/api/subjects/${subjectId}?userId=${CURRENT_USER_ID}`, {
    method: 'DELETE',
  });
}

export async function fetchTodayProgress() {
  return request(`/api/sessions/today?userId=${CURRENT_USER_ID}`);
}

export async function startQuestSession(subjectName, durationSeconds) {
  return request('/api/sessions/start', {
    method: 'POST',
    body: JSON.stringify({
      userId: CURRENT_USER_ID,
      subject: subjectName,
      durationSeconds,
    }),
  });
}

export async function completeQuestSession(sessionId) {
  return request(`/api/sessions/${sessionId}/complete`, {
    method: 'POST',
  });
}

export async function abandonQuestSession(sessionId) {
  return request(`/api/sessions/${sessionId}/abandon`, {
    method: 'POST',
  });
}

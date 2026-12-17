const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, { status = 0, isNetworkError = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

async function request(path, options = {}, { onUnauthorized } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options);
  } catch {
    throw new ApiError('Server is waking up or offline, try again.', {
      status: 0,
      isNetworkError: true,
    });
  }

  if (response.status === 401 && onUnauthorized) {
    onUnauthorized();
  }

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}.`;
    try {
      const data = await response.json();
      if (data && typeof data.detail === 'string' && data.detail.trim()) {
        detail = data.detail;
      } else if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
        detail = data.detail[0].msg;
      }
    } catch {
      // Ignore non-JSON error body
    }
    throw new ApiError(detail, { status: response.status });
  }

  return response.json();
}

function authHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function registerUser({ email, password }) {
  return request('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

export function loginUser({ email, password }) {
  return request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

export function fetchCurrentUser({ token, onUnauthorized }) {
  return request('/auth/me', { headers: authHeaders(token) }, { onUnauthorized });
}

export function logoutUser({ token }) {
  return request('/auth/logout', {
    method: 'POST',
    headers: authHeaders(token),
  });
}

export function deleteAccount({ token, onUnauthorized }) {
  return request('/auth/me', { method: 'DELETE', headers: authHeaders(token) }, { onUnauthorized });
}

export function analyzeResume({ file, jdText, jobLabel, token, onUnauthorized }) {
  const formData = new FormData();
  formData.append('resume', file);
  formData.append('jd', jdText);
  if (jobLabel && jobLabel.trim()) {
    formData.append('job_label', jobLabel.trim());
  }

  return request(
    '/analyze',
    {
      method: 'POST',
      headers: authHeaders(token),
      body: formData,
    },
    { onUnauthorized: token ? onUnauthorized : undefined }
  );
}

export function fetchHistory({ token, onUnauthorized }) {
  return request('/history', { headers: authHeaders(token) }, { onUnauthorized });
}

export function deleteHistoryItem({ id, token, onUnauthorized }) {
  return request(
    `/history/${id}`,
    { method: 'DELETE', headers: authHeaders(token) },
    { onUnauthorized }
  );
}

export function clearHistory({ token, onUnauthorized }) {
  return request('/history', { method: 'DELETE', headers: authHeaders(token) }, { onUnauthorized });
}

export function submitFeedback({ rating, comment }) {
  return request('/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      rating,
      comment: comment?.trim() ? comment.trim() : null,
    }),
  });
}

export function fetchStats() {
  return request('/stats');
}

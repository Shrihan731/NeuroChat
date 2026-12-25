const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/+$/, '');

export async function checkHealth(signal) {
  const response = await fetch(`${API_BASE}/health`, { signal });
  if (!response.ok) throw new Error(`Health check failed (${response.status})`);
  return response.json();
}

export async function sendMessage(message, sessionId, signal) {
  const response = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, session_id: sessionId }),
    signal
  });
  let payload;
  try { payload = await response.json(); } catch { payload = null; }
  if (!response.ok) {
    const detail = payload?.detail;
    throw new Error(typeof detail === 'string' ? detail : `The request failed (${response.status}). Please try again.`);
  }
  if (!payload || typeof payload.response !== 'string') throw new Error('The server returned an unexpected response.');
  return payload;
}

export async function clearSession(sessionId) {
  const response = await fetch(`${API_BASE}/clear`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId })
  });
  if (!response.ok) throw new Error(`Could not clear the server session (${response.status}).`);
  return response.json();
}

export { API_BASE };
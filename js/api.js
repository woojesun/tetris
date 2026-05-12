const API_BASE = 'http://localhost:8000';

const api = {
  async _req(method, path, body, token) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.detail || '오류가 발생했습니다.');
    return data;
  },

  register: (email, username, password) =>
    api._req('POST', '/api/auth/register', { email, username, password }),

  login: (email, password) =>
    api._req('POST', '/api/auth/login', { email, password }),

  me: (token) =>
    api._req('GET', '/api/auth/me', undefined, token),

  saveScore: (token, score, level, lines) =>
    api._req('POST', '/api/scores', { score, level, lines }, token),

  topScore: () =>
    api._req('GET', '/api/scores/top'),

  leaderboard: (limit = 10) =>
    api._req('GET', `/api/scores/leaderboard?limit=${limit}`),

  myScores: (token) =>
    api._req('GET', '/api/scores/me', undefined, token),
};

const authStore = {
  _T: 'tetris_token',
  _U: 'tetris_user',
  getToken() { return localStorage.getItem(this._T); },
  getUser() {
    try { return JSON.parse(localStorage.getItem(this._U)); } catch { return null; }
  },
  save(token, user) {
    localStorage.setItem(this._T, token);
    localStorage.setItem(this._U, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(this._T);
    localStorage.removeItem(this._U);
  },
};

import axios from 'axios';
import { clearSession, getActiveScope, getTokenForRequest, setActiveScope } from '../lib/sessionStore';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  // Allow callers to pin a scope for dual-session hydration
  if (config.authScope) {
    setActiveScope(config.authScope);
  }
  const token = getTokenForRequest();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const url = String(error.config?.url || '');
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/signup');
    const scope = error.config?.authScope || getActiveScope();

    if (status === 401 && !isAuthAttempt && scope) {
      clearSession(scope);
      window.dispatchEvent(new CustomEvent('glf-auth-logout', { detail: { scope } }));
    }
    return Promise.reject(error);
  }
);

export default api;
export { API_BASE };

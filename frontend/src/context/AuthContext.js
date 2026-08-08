import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api/client';
import {
  clearLegacyAuth,
  clearSession,
  getActiveScope,
  readSession,
  scopeFromPath,
  setActiveScope,
  writeSession,
} from '../lib/sessionStore';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const location = useLocation();
  const [adminSession, setAdminSession] = useState(() => {
    clearLegacyAuth();
    return readSession('admin');
  });
  const [userSession, setUserSession] = useState(() => readSession('user'));
  const [scope, setScopeState] = useState(() => scopeFromPath(location.pathname) || getActiveScope() || 'user');
  const [loading, setLoading] = useState(true);

  const setScope = useCallback((next) => {
    if (next !== 'admin' && next !== 'user') return;
    setActiveScope(next);
    setScopeState(next);
  }, []);

  const persistScope = useCallback((nextScope, token, user) => {
    writeSession(nextScope, token, user);
    const next = { token, user };
    if (nextScope === 'admin') setAdminSession(next);
    else setUserSession(next);
  }, []);

  useEffect(() => {
    const pathScope = scopeFromPath(location.pathname);
    if (pathScope) setScope(pathScope);
  }, [location.pathname, setScope]);

  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      const checks = [
        { scope: 'admin', session: readSession('admin') },
        { scope: 'user', session: readSession('user') },
      ];

      await Promise.all(
        checks.map(async ({ scope: s, session }) => {
          if (!session.token) {
            persistScope(s, null, null);
            return;
          }
          try {
            const { data } = await api.get('/auth/me', {
              authScope: s,
              headers: { Authorization: `Bearer ${session.token}` },
            });
            if (!cancelled) persistScope(s, session.token, data.user);
          } catch {
            if (!cancelled) persistScope(s, null, null);
          }
        })
      );

      if (!cancelled) {
        const pathScope = scopeFromPath(window.location.pathname);
        if (pathScope) setScope(pathScope);
        setLoading(false);
      }
    }

    hydrate();
    return () => {
      cancelled = true;
    };
  }, [persistScope, setScope]);

  useEffect(() => {
    const onForcedLogout = (event) => {
      const logoutScope = event?.detail?.scope || getActiveScope();
      if (logoutScope) {
        persistScope(logoutScope, null, null);
        clearSession(logoutScope);
      }
    };
    window.addEventListener('glf-auth-logout', onForcedLogout);
    return () => window.removeEventListener('glf-auth-logout', onForcedLogout);
  }, [persistScope]);

  const activeSession = scope === 'admin' ? adminSession : userSession;
  const user = activeSession?.user || null;
  const token = activeSession?.token || null;

  const login = async (email, password, requireAdmin = false) => {
    const { data } = await api.post('/auth/login', { email, password, requireAdmin });
    const nextScope = data.user.role === 'admin' ? 'admin' : 'user';
    if (requireAdmin && data.user.role !== 'admin') {
      throw Object.assign(new Error('Admin credentials required'), {
        response: { data: { message: 'Admin credentials required' } },
      });
    }
    persistScope(nextScope, data.token, data.user);
    setScope(nextScope);
    return data.user;
  };

  const signup = async (payload) => {
    const { data } = await api.post('/auth/signup', payload);
    persistScope('user', data.token, data.user);
    setScope('user');
    return data.user;
  };

  const logout = () => {
    const current = scopeFromPath(location.pathname) || scope;
    persistScope(current, null, null);
    clearSession(current);
  };

  const updateUser = (next) => {
    const current = user?.role === 'admin' ? 'admin' : 'user';
    persistScope(current, token, next);
  };

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      scope,
      setScope,
      adminSession,
      userSession,
      isAuthenticated: !!user,
      isAdmin: user?.role === 'admin',
      hasAdminSession: !!(adminSession?.token && adminSession?.user?.role === 'admin'),
      hasUserSession: !!(userSession?.token && userSession?.user?.role === 'user'),
      login,
      signup,
      logout,
      updateUser,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, token, loading, scope, adminSession, userSession, setScope]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

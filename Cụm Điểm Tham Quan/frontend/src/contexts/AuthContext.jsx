import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { STORAGE_KEYS } from '../config/axiosClient';
import { authService } from '../services/common/authService';

const AuthContext = createContext(null);

function loadStored(role) {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS[role]);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [sessions, setSessions] = useState(() => ({
    KH: loadStored('KH'),
    KDL: loadStored('KDL'),
    SAN: loadStored('SAN'),
  }));

  const saveSession = useCallback((role, token, actorObj) => {
    const next = { token, role, profile: actorObj };
    localStorage.setItem(STORAGE_KEYS[role], JSON.stringify(next));
    setSessions((prev) => ({ ...prev, [role]: next }));
    return next;
  }, []);

  const logoutRole = useCallback((role) => {
    localStorage.removeItem(STORAGE_KEYS[role]);
    setSessions((prev) => ({ ...prev, [role]: null }));
  }, []);

  const updateProfileInSession = useCallback((role, nextProfile) => {
    setSessions((prev) => {
      const current = prev[role];
      if (!current) return prev;
      const updated = { ...current, profile: { ...current.profile, ...nextProfile } };
      localStorage.setItem(STORAGE_KEYS[role], JSON.stringify(updated));
      return { ...prev, [role]: updated };
    });
  }, []);

  const registerKh = useCallback(
    async (payload) => {
      const res = await authService.khRegister(payload);
      return saveSession('KH', res.token, res.user);
    },
    [saveSession]
  );

  const loginKh = useCallback(
    async (payload) => {
      const res = await authService.khLogin(payload);
      return saveSession('KH', res.token, res.user);
    },
    [saveSession]
  );

  const registerKdl = useCallback(
    async (formData) => {
      const res = await authService.kdlRegister(formData);
      return saveSession('KDL', res.token, res.kdl);
    },
    [saveSession]
  );

  const loginKdl = useCallback(
    async (payload) => {
      const res = await authService.kdlLogin(payload);
      return saveSession('KDL', res.token, res.kdl);
    },
    [saveSession]
  );

  const loginSan = useCallback(
    async (payload) => {
      const res = await authService.sanLogin(payload);
      return saveSession('SAN', res.token, res.san);
    },
    [saveSession]
  );

  const value = useMemo(
    () => ({
      sessions,
      khSession: sessions.KH,
      kdlSession: sessions.KDL,
      sanSession: sessions.SAN,
      registerKh,
      loginKh,
      registerKdl,
      loginKdl,
      loginSan,
      logoutRole,
      updateProfileInSession,
    }),
    [sessions, registerKh, loginKh, registerKdl, loginKdl, loginSan, logoutRole, updateProfileInSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

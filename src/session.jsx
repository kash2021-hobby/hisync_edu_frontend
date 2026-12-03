import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearTokens, login as loginRequest, logout as logoutRequest, refreshSession, saveTokens, tokens } from './api.js';

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [status, setStatus] = useState('loading');
  const [user, setUser] = useState(null);

  useEffect(() => {
    let live = true;
    async function restore() {
      const current = tokens();
      if (!current.access && !current.refresh) {
        if (live) setStatus('signed-out');
        return;
      }
      try {
        if (!current.access) await refreshSession();
        const me = await api('/api/me');
        if (!live) return;
        setUser(me);
        setStatus('ready');
      } catch {
        clearTokens();
        if (live) {
          setUser(null);
          setStatus('signed-out');
        }
      }
    }
    restore();
    return () => { live = false; };
  }, []);

  const value = useMemo(() => ({
    status,
    user,
    async signIn(email, password, tenantId) {
      const result = await loginRequest(email, password, tenantId);
      saveTokens(result.accessToken, result.refreshToken);
      setUser(result.user);
      setStatus('ready');
      return result.user;
    },
    async signOut() {
      await logoutRequest();
      setUser(null);
      setStatus('signed-out');
    },
  }), [status, user]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  return useContext(SessionContext);
}

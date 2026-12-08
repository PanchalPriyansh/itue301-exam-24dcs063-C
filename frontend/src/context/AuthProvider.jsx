import { useCallback, useMemo, useState } from 'react';
import { AuthContext } from './AuthContext';

const STORAGE_KEY = 'medislot_auth';

// Reads the JWT payload (base64url) to know when the token expires.
function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return !payload.exp || payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

// Restore a still-valid session from localStorage so a page refresh keeps you logged in.
function loadStoredAuth() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored?.token && stored?.user && !isTokenExpired(stored.token)) {
      return stored;
    }
  } catch {
    // ignore corrupted storage
  }
  localStorage.removeItem(STORAGE_KEY);
  return { token: null, user: null };
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadStoredAuth);

  const login = useCallback((token, user) => {
    const next = { token, user };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setAuth(next);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAuth({ token: null, user: null });
  }, []);

  // { user, token, role } + login() and logout()
  const value = useMemo(
    () => ({
      user: auth.user,
      token: auth.token,
      role: auth.user?.role ?? null,
      login,
      logout,
    }),
    [auth, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

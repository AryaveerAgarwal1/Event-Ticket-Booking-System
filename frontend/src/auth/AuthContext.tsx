import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setAuthToken, setUnauthorizedHandler } from '../api/client';
import { authApi } from '../api/endpoints';
import type { AuthResponse, User } from '../api/types';

interface AuthState {
  user: User | null;
  token: string | null;
}

interface AuthContextValue extends AuthState {
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
}

const STORAGE_KEY = 'frontrow.auth';

/** Browser storage can be unavailable (privacy modes); never let that break the app. */
const readStored = (): AuthState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AuthState;
  } catch {
    /* ignore */
  }
  return { user: null, token: null };
};

const writeStored = (state: AuthState) => {
  try {
    if (state.token) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>(() => {
    const stored = readStored();
    setAuthToken(stored.token);
    return stored;
  });

  const apply = useCallback((next: AuthState) => {
    setAuthToken(next.token);
    writeStored(next);
    setState(next);
  }, []);

  const logout = useCallback(() => apply({ user: null, token: null }), [apply]);

  // An expired/invalid token anywhere in the app logs the user out.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const fromResponse = useCallback(
    (res: AuthResponse) => {
      apply({ user: res.user, token: res.token });
      return res.user;
    },
    [apply],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      isAdmin: state.user?.role === 'admin',
      login: async (email, password) => fromResponse(await authApi.login({ email, password })),
      register: async (name, email, password) => fromResponse(await authApi.register({ name, email, password })),
      logout,
    }),
    [state, fromResponse, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  deleteAccount as apiDeleteAccount,
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../api/client';
import { useToast } from './ToastContext';

const TOKEN_KEY = 'rm_access_token';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { showToast } = useToast();
  const [token, setToken] = useState(() =>
    typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_KEY) : null
  );
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(Boolean(token));

  const clearSession = useCallback(() => {
    window.localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const handleExpiredSession = useCallback(() => {
    clearSession();
    showToast('Your session expired. Please log in again.', 'error');
  }, [clearSession, showToast]);

  useEffect(() => {
    if (!token) {
      setInitializing(false);
      return;
    }

    let cancelled = false;
    fetchCurrentUser({
      token,
      onUnauthorized: () => {
        if (!cancelled) {
          handleExpiredSession();
        }
      },
    })
      .then((userData) => {
        if (!cancelled) setUser(userData);
      })
      .catch(() => {
        // Keep token on transient network error; 401 is handled by onUnauthorized
      })
      .finally(() => {
        if (!cancelled) setInitializing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, handleExpiredSession]);

  const register = useCallback(async ({ email, password }) => {
    const data = await registerUser({ email, password });
    window.localStorage.setItem(TOKEN_KEY, data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await loginUser({ email, password });
    window.localStorage.setItem(TOKEN_KEY, data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    const currentToken = token;
    clearSession();
    if (currentToken) {
      try {
        await logoutUser({ token: currentToken });
      } catch {
        // Session is already cleared locally
      }
    }
    showToast('You have been logged out.', 'info');
  }, [token, clearSession, showToast]);

  const removeAccount = useCallback(async () => {
    if (!token) return;
    await apiDeleteAccount({ token, onUnauthorized: handleExpiredSession });
    clearSession();
    showToast('Your account and all saved history have been deleted.', 'success');
  }, [token, handleExpiredSession, clearSession, showToast]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        initializing,
        isAuthenticated: Boolean(user && token),
        register,
        login,
        logout,
        removeAccount,
        handleExpiredSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

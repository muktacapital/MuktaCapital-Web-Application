import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  setAuthFailureHandler,
  tokenStorage,
  type AuthResponse,
  type UserInfo,
} from '../api/axiosClient';
import { logoutUser } from '../features/auth/api/authApi';
import { AuthContext, type AuthContextValue } from './AuthContext';

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  // Page refresh par bhi login bana rahe: localStorage se user padho
  const [user, setUser] = useState<UserInfo | null>(() =>
    tokenStorage.getAccessToken() ? tokenStorage.getUser() : null,
  );

  // Refresh token bhi fail ho jaye to axios yahi chalata hai.
  // User null hote hi ProtectedRoute apne aap /login par bhej deta hai.
  useEffect(() => {
    setAuthFailureHandler(() => setUser(null));
  }, []);

  const login = useCallback((auth: AuthResponse) => {
    tokenStorage.setSession(auth);
    setUser(auth.user ?? null);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    try {
      if (refreshToken) {
        await logoutUser(refreshToken);
      }
    } catch {
      // Server tak na pahunche to bhi local logout hona chahiye
    }
    tokenStorage.clear();
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (...roles: string[]) => {
      if (!user) return false;
      if (roles.length === 0) return true;
      const current = user.role.toLowerCase();
      return roles.some((role) => role.toLowerCase() === current);
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAuthenticated: user !== null, login, logout, hasRole }),
    [user, login, logout, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  setAuthFailureHandler,
  tokenStorage,
  type AuthResponse,
  type UserInfo,
} from '../api/axiosClient';
import { logoutUser } from '../features/auth/api/authApi';
import { isRoleAllowed } from '../lib/roles';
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

  // hasRole('Trader') = Trader ke liye true, aur Admin ke liye bhi (Admin ko sab ka access hai)
  const hasRole = useCallback(
    (...roles: string[]) => {
      if (!user) return false;
      if (roles.length === 0) return true;
      return isRoleAllowed(user.role, roles);
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAuthenticated: user !== null, login, logout, hasRole }),
    [user, login, logout, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
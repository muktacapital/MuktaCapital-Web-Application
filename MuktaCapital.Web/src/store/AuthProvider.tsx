import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  setAuthFailureHandler,
  tokenStorage,
  type AuthResponse,
  type UserInfo,
} from '../api/axiosClient';
import { supportSession, type SupportSessionData } from '../api/supportSession';
import { logoutUser } from '../features/auth/api/authApi';
import { isRoleAllowed } from '../lib/roles';
import { endSupportSession as endSupportSessionApi } from '../features/superadmin/api/superAdminApi';

import { AuthContext, type AuthContextValue } from './AuthContext';

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  // Super Admin ka apna login (page refresh par bhi bana rahe)
  const [baseUser, setBaseUser] = useState<UserInfo | null>(() =>
    tokenStorage.hasBaseSession() ? tokenStorage.getBaseUser() : null,
  );

  // Business ka support session (alag, sirf isi tab mein)
  const support = useSyncExternalStore(supportSession.subscribe, supportSession.get);

  // Support session ke dauraan user = business ka Admin-level view
  const user = useMemo<UserInfo | null>(
    () =>
      support
        ? {
            userId: support.user.userId,
            fullName: support.user.fullName,
            email: '',
            roleId: '',
            role: support.user.role,
          }
        : baseUser,
    [support, baseUser],
  );

  // Refresh token bhi fail ho jaye to axios yahi chalata hai
  useEffect(() => {
    setAuthFailureHandler(() => setBaseUser(null));
  }, []);

  const login = useCallback((auth: AuthResponse) => {
    tokenStorage.setSession(auth);
    setBaseUser(auth.user ?? null);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem('mc_refresh_token');
    supportSession.clear();

    try {
      if (refreshToken) {
        await logoutUser(refreshToken);
      }
    } catch {
      // Server tak na pahunche to bhi local logout hona chahiye
    }

    tokenStorage.clear();
    setBaseUser(null);
  }, []);

  const startSupportSession = useCallback((data: SupportSessionData) => {
    supportSession.set(data);
  }, []);

  const endSupportSession = useCallback(async (): Promise<string | null> => {
    const current = supportSession.get();
    if (!current) return null;

    // Pehle overlay hatao, taaki agli call Super Admin ke apne token se jaye
    supportSession.clear();

    try {
      await endSupportSessionApi(current.sessionId);
    } catch {
      // Audit likhna fail ho to bhi user ko bahar nikalo
    }

    return current.business.id;
  }, []);

  const hasRole = useCallback(
    (...roles: string[]) => {
      if (!user) return false;
      if (roles.length === 0) return true;
      return isRoleAllowed(user.role, roles);
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      login,
      logout,
      hasRole,
      supportSession: support,
      startSupportSession,
      endSupportSession,
    }),
    [user, login, logout, hasRole, support, startSupportSession, endSupportSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
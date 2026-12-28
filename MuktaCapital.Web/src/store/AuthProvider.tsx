import {useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode,
} from 'react';
import {restoreBaseSession, setAuthFailureHandler, tokenStorage, type AuthResponse, type UserInfo,
} from '../api/axiosClient';
import { supportSession, type SupportSessionData } from '../api/supportSession';
import { logoutUser } from '../features/auth/api/authApi';
import { endCurrentSupportSession } from '../features/superadmin/api/superAdminApi';
import { isRoleAllowed } from '../lib/roles';
import { AuthContext, type AuthContextValue } from './AuthContext';

// Sabse upar wala session pehle server par band karo, phir stack se hatao
const endTopSupportSession = async (): Promise<void> => {
  if (!supportSession.isActive()) return;

  try {
    await endCurrentSupportSession();
  } catch {
    // Server band na kar paye (expire ho chuka ho) tab bhi user ko bahar nikalo
  }

  supportSession.pop();
};

const endAllSupportSessions = async (): Promise<void> => {
  while (supportSession.isActive()) {
    await endTopSupportSession();
  }
};

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  // Super Admin ka apna login (page refresh par bhi bana rahe)
  const [baseUser, setBaseUser] = useState<UserInfo | null>(() =>
    tokenStorage.hasBaseSession() ? tokenStorage.getBaseUser() : null,
  );

  // Business / user ka support session (sirf isi tab mein)
  const support = useSyncExternalStore(supportSession.subscribe, supportSession.get);
  const supportStack = useSyncExternalStore(supportSession.subscribe, supportSession.getStack);

  // Support session mein "user" wahi jiska account khola hai: uska role, naam, layout, sidebar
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

  // Access tokens live in memory, so restore the base login in each newly opened tab.
  // A Super Admin support session has its own token and must not trigger base-session restore.
  useEffect(() => {
    if (!baseUser || support) return;
    // 401 handling clears a genuinely expired session centrally. Keep the
    // cached identity during temporary network or rate-limit failures.
    void restoreBaseSession().catch(() => undefined);
  }, [baseUser, support]);

  const login = useCallback((auth: AuthResponse) => {
    tokenStorage.setSession(auth);
    setBaseUser(auth.user ?? null);
  }, []);

  const logout = useCallback(async () => {
    await endAllSupportSessions();

    try {
      await logoutUser();
    } catch {
      // Server tak na pahunche to bhi local logout hona chahiye
    }

    tokenStorage.clear();
    setBaseUser(null);
  }, []);

  const startSupportSession = useCallback((data: SupportSessionData) => {
    supportSession.push(data);
  }, []);

  const endSupportSession = useCallback(async () => {
    await endTopSupportSession();
  }, []);

  const exitSupportSessions = useCallback(async () => {
    await endAllSupportSessions();
  }, []);

  const hasRole = useCallback(
    (...roles: string[]) => {
      if (!user) return false;
      if (roles.length === 0) return true;
      return isRoleAllowed(user.role, roles);
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(() => ({
    user,
    isAuthenticated: user !== null,
    login,
    logout,
    hasRole,
    supportSession: support,
    supportStack,
    superAdminName: baseUser?.fullName ?? null,
    startSupportSession,
    endSupportSession,
    exitSupportSessions,
  }),
    [
      user,
      login,
      logout,
      hasRole,
      support,
      supportStack,
      baseUser,
      startSupportSession,
      endSupportSession,
      exitSupportSessions,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

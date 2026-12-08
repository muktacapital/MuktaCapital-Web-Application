import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { setAuthFailureHandler, tokenStorage, type AuthResponse, type UserInfo } from '../api/axiosClient';
import { supportSession, type SupportSessionData } from '../api/supportSession';
import { logoutUser } from '../features/auth/api/authApi';
import { isRoleAllowed } from '../lib/roles';
import { endSupportSession as endSupportSessionApi } from '../features/superadmin/api/superAdminApi';
import { AuthContext, type AuthContextValue } from './AuthContext';

interface AuthProviderProps { children: ReactNode; }

export function AuthProvider({ children }: AuthProviderProps) {
  // 1. Super Admin ka apna original login (persistent)
  const [baseUser, setBaseUser] = useState<UserInfo | null>(() =>
    tokenStorage.hasBaseSession() ? tokenStorage.getBaseUser() : null,
  );

  // 2. Business Support Session (ephemeral, tab-only)
  const support = useSyncExternalStore(supportSession.subscribe, supportSession.get);

  // 3. Derived Flags
  const isSupportSession = !!support;
  const supportBusinessId = support?.business.id ?? null;
  const originalRole = baseUser?.role ?? null;

  // 4. Current "View" User (UI ke liye)
  const user = useMemo<UserInfo | null>(() => {
    if (support) {
      // Support mode: Business ka user (role: Admin/Trader/etc.)
      return {
        userId: support.user.userId,
        fullName: support.user.fullName,
        email: '',
        roleId: '',
        role: support.user.role,
      };
    }
    return baseUser; // Normal mode: Apna user
  }, [support, baseUser]);

  // 5. Axios Failure Handler
  useEffect(() => {
    setAuthFailureHandler(() => setBaseUser(null));
  }, []);

  // 6. Login / Logout
  const login = useCallback((auth: AuthResponse) => {
    tokenStorage.setSession(auth);
    setBaseUser(auth.user ?? null);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem('mc_refresh_token');
    supportSession.clear();
    try { if (refreshToken) await logoutUser(refreshToken); } catch {}
    tokenStorage.clear();
    setBaseUser(null);
  }, []);

  // 7. Support Session Actions
  const startSupportSession = useCallback((data: SupportSessionData) => {
    supportSession.set(data); // Token swap yahan hota hai
  }, []);

  const endSupportSession = useCallback(async (): Promise<string | null> => {
    const current = supportSession.get();
    if (!current) return null;

    // Pehle local clear karo taaki API call SuperAdmin token se jaye
    supportSession.clear();

    try { await endSupportSessionApi(current.sessionId); } catch {}
    return current.business.id;
  }, []);

  // 8. Role Check
  const hasRole = useCallback((...roles: string[]) => {
    if (!user) return false;
    if (roles.length === 0) return true;
    return isRoleAllowed(user.role, roles);
  }, [user]);

  // 9. Context Value
  const value = useMemo<AuthContextValue>(() => ({
    user,
    isAuthenticated: user !== null,
    login,
    logout,
    hasRole,
    // Naye Flags
    isSupportSession,
    supportBusinessId,
    originalRole,
    supportSession: support, // Raw data for Banner
    startSupportSession,
    endSupportSession,
  }), [
    user, login, logout, hasRole,
    isSupportSession, supportBusinessId, originalRole,
    support, startSupportSession, endSupportSession
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

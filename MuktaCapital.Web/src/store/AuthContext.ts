import { createContext } from 'react';
import type { AuthResponse, UserInfo } from '../api/axiosClient';
import type { SupportSessionData } from '../api/supportSession';

export interface AuthContextValue {
  /** Abhi jo "user" hai. Support session mein: jis account ko khola hai wahi. */
  user: UserInfo | null;
  isAuthenticated: boolean;
  login: (auth: AuthResponse) => void;
  logout: () => Promise<void>;
  /** hasRole('Trader') = Trader ke liye true, aur Admin/SuperAdmin ke liye bhi */
  hasRole: (...roles: string[]) => boolean;

  /** Sabse upar wala support session (business ya user-level), warna null */
  supportSession: SupportSessionData | null;
  /** Poora stack: [business, user?] */
  supportStack: readonly SupportSessionData[];
  /** Super Admin ka apna naam (banner mein dikhane ke liye) */
  superAdminName: string | null;

  startSupportSession: (data: SupportSessionData) => void;
  /** Ek level upar: user se business tak. */
  endSupportSession: () => Promise<void>;
  /** Seedha Super Admin par: saare support sessions band. */
  exitSupportSessions: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
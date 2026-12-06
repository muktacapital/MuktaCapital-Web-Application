import { createContext } from 'react';
import type { AuthResponse, UserInfo } from '../api/axiosClient';
import type { SupportSessionData } from '../api/supportSession';

export interface AuthContextValue {
  user: UserInfo | null;
  isAuthenticated: boolean;
  login: (auth: AuthResponse) => void;
  logout: () => Promise<void>;
  /** hasRole('Trader') = Trader ke liye true, aur Admin/SuperAdmin ke liye bhi */
  hasRole: (...roles: string[]) => boolean;

  /** Super Admin ne kisi business mein "login" kiya ho to uski details, warna null */
  supportSession: SupportSessionData | null;
  startSupportSession: (data: SupportSessionData) => void;
  /** Overlay hatao aur audit mein session end likho. Business ki id wapas deta hai. */
  endSupportSession: () => Promise<string | null>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
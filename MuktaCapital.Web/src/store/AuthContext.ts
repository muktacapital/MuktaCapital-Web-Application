import { createContext } from 'react';
import type { AuthResponse, UserInfo } from '../api/axiosClient';

export interface AuthContextValue {
  user: UserInfo | null;
  isAuthenticated: boolean;
  /** Login ya register ke baad backend ka response yahan do */
  login: (auth: AuthResponse) => void;
  logout: () => Promise<void>;
  /** hasRole('Admin', 'Trader') = in mein se koi ek role ho to true */
  hasRole: (...roles: string[]) => boolean;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
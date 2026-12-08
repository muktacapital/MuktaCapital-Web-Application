import { createContext } from 'react';
import type { AuthResponse, UserInfo } from '../api/axiosClient';
import type { SupportSessionData } from '../api/supportSession'; // Ye tumhara existing type hai

export interface AuthContextValue {
  user: UserInfo | null;
  isAuthenticated: boolean;
  login: (auth: AuthResponse) => void;
  logout: () => Promise<void>;
  hasRole: (...roles: string[]) => boolean;

  // --- Naye Fields ---
  /** True agar Super Admin kisi business ke andar support session mein hai */
  isSupportSession: boolean;
  /** Us business ka ID */
  supportBusinessId: string | null;
  /** Super Admin ka original role (hamesha "SuperAdmin") */
  originalRole: string | null;
  /** Raw support session data (banner ke liye: business.name, expiresAtUtc) */
  supportSession: SupportSessionData | null;

  startSupportSession: (data: SupportSessionData) => void;
  endSupportSession: () => Promise<string | null>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

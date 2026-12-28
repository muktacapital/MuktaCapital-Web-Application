import axios, { type AxiosError,type AxiosResponse,type InternalAxiosRequestConfig,
} from 'axios';
import { supportSession } from './supportSession';
import toast from 'react-hot-toast';

// ======================================================
// CONFIG
// ======================================================

export const API_BASE_URL: string =import.meta.env.VITE_API_BASE_URL ?? 'https://localhost:44381';

const LOGIN_PATH = '/login';

export const API_ENDPOINTS = {
  login: '/api/auth/login',
  register: '/api/auth/register',
  refresh: '/api/auth/refresh',
  logout: '/api/auth/logout',
} as const;

const HTTP_STATUS = {
  unauthorized: 401,
} as const;

// Inn URLs ka 401 = galat email/password. Refresh try nahi karna.
const NO_REFRESH_URLS: string[] = [API_ENDPOINTS.login, API_ENDPOINTS.register];

const AUTH_STORAGE_KEYS = {
  user: 'mc_user',
} as const;
let inMemoryAccessToken: string | null = null;
// Remove tokens left behind by earlier builds that stored bearer credentials in Web Storage.
if (typeof window !== 'undefined') {
  localStorage.removeItem('mc_access_token');
  localStorage.removeItem('mc_refresh_token');
}

// ======================================================
// TYPES (backend ke AuthResponse aur error formats se match)
// ======================================================

export interface UserInfo {
  userId: string;
  fullName: string;
  email: string;
  roleId: string | number;
  role: string;
}

export interface AuthResponse {
  accessToken: string;
  accessTokenExpiresAtUtc: string;
  user?: UserInfo;
}

// Backend ke teeno formats: { error }, ProblemDetails, validation { errors }
export interface ApiErrorResponse {
  error?: string;
  detail?: string;
  title?: string;
  status?: number;
  errors?: Record<string, string[]>;
  errorId?: string; // tblExceptionHandling ki row ki id
  traceId?: string;
}

type RetryableRequest = InternalAxiosRequestConfig & { _retry?: boolean };

// Kisi request par toast band karna ho: api.get(url, { skipErrorToast: true })
declare module 'axios' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
  interface AxiosRequestConfig<D = any> {
    skipErrorToast?: boolean;
  }
}

// ======================================================
// TOKEN STORAGE
// NOTE: abhi testing ke liye localStorage. Live hone se pehle refresh token
// ko HttpOnly cookie mein le jaana hai (backend change lagega).
// ======================================================

export const tokenStorage = {
  getAccessToken: (): string | null =>
    supportSession.isActive()
      ? supportSession.getToken()
      : inMemoryAccessToken,

  // Support session mein refresh nahi hota

  // Super Admin ka apna login (support overlay ko chhode bina)
  hasBaseSession: (): boolean => localStorage.getItem(AUTH_STORAGE_KEYS.user) !== null,

  getBaseUser: (): UserInfo | null => {
    const raw = localStorage.getItem(AUTH_STORAGE_KEYS.user);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserInfo;
    } catch {
      return null;
    }
  },

  getUser: (): UserInfo | null => {
    const support = supportSession.get();
    if (support) {
      return {
        userId: support.user.userId,
        fullName: support.user.fullName,
        email: '',
        roleId: '',
        role: support.user.role,
      };
    }
    return tokenStorage.getBaseUser();
  },

  // Login, register aur refresh ke baad yahi call hota hai
  setSession: (auth: AuthResponse): void => {
    inMemoryAccessToken = auth.accessToken;
    if (auth.user) {
      localStorage.setItem(AUTH_STORAGE_KEYS.user, JSON.stringify(auth.user));
    }
  },

  clear: (): void => {
    inMemoryAccessToken = null;
    localStorage.removeItem(AUTH_STORAGE_KEYS.user);
  },
};

// ======================================================
// LOGIN PAR BHEJNA
// Router ke saath navigate karna ho to ek baar setAuthFailureHandler lagao.
// Na lagao to seedha /login par page reload hoga.
// ======================================================

let authFailureHandler: (() => void) | null = null;

export const setAuthFailureHandler = (handler: () => void): void => {
  authFailureHandler = handler;
};

const redirectToLogin = (): void => {
  if (authFailureHandler) {
    authFailureHandler();
    return;
  }
  if (window.location.pathname !== LOGIN_PATH) {
    window.location.assign(LOGIN_PATH);
  }
};

const handleSessionExpired = (): void => {
  // Support session ka token khatam: sirf wahi band karo, Super Admin ka apna login bana rahe
  if (supportSession.isActive()) {
    supportSession.clear();
    toast.error('Support session ended. Please open the account again.', {
      id: 'support-session-ended',
    });
    window.location.assign('/superadmin/businesses');
    return;
  }

  tokenStorage.clear();
  toast.error('Session expired. Please login again.', { id: 'session-expired' });
  redirectToLogin();
};

// ======================================================
// AXIOS INSTANCE: poore app mein isi ko use karo
// ======================================================

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30_000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

const setAuthorizationHeader = (
  config: InternalAxiosRequestConfig,
  token: string,
): void => {
  config.headers.set('Authorization', `Bearer ${token}`);
};

// ======================================================
// ERROR MESSAGE: har error ke liye user ko dikhne layak text
// ======================================================

const getMessageForStatus = ( status: number, data: ApiErrorResponse | undefined,): string => {
  switch (status) {
    case 400:
      return data?.title || 'Invalid request. Please check your input.';
    case 401:
      return 'Session expired. Please login again.';
    case 403:
      return "You don't have permission to do this.";
    case 404:
      return 'Requested data not found.';
    case 405:
      return 'This action is not allowed.';
    case 408:
      return 'Request timed out. Please try again.';
    case 409:
      return 'This record already exists or was changed by someone else.';
    case 413:
      return 'File is too large. Please upload a smaller file.';
    case 415:
      return 'This file type is not supported.';
    case 422:
      return data?.title || 'Some of the data you entered is invalid.';
    case 429:
      return 'Too many requests. Please wait a moment and try again.';
    case 500:
      return 'Server error. Please try again later.';
    case 502:
      return 'Server is not responding properly. Please try again.';
    case 503:
      return 'Service is temporarily unavailable. Please try again shortly.';
    case 504:
      return 'Server took too long to respond. Please try again.';
    default:
      return status >= 500
        ? 'Server error. Please try again later.'
        : 'Something went wrong. Please try again.';
  }
};

export const getApiErrorMessage = ( error: unknown, fallback = 'Something went wrong. Please try again.',): string => {
  if (!axios.isAxiosError<ApiErrorResponse>(error)) {
    return fallback;
  }

  // 1) Server tak request pahunchi hi nahi / jawab hi nahi aaya
  if (!error.response) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'Request timed out. Please try again.';
    }
    return 'Cannot reach the server. Please check your internet connection.';
  }

  const status = error.response.status;
  const raw: unknown = error.response.data;
  const data =typeof raw === 'object' && raw !== null ? (raw as ApiErrorResponse) : undefined;

  // 2) Backend ne khud message diya ({ error } ya validation errors)
  if (data?.error) return data.error;

  const firstValidationError = data?.errors
    ? Object.values(data.errors).flat()[0]
    : undefined;
  if (firstValidationError) return firstValidationError;

  // 4xx par backend ka detail user ke liye safe hai (500+ par nahi)
  if (status < 500 && data?.detail) return data.detail;

  // 3) Backend ne message nahi diya to status code ke hisaab se
  const message = getMessageForStatus(status, data);

  // Server error par errorId jodo, tblExceptionHandling mein wahi row milegi
  if (status >= 500 && data?.errorId) {
    return `${message} (Ref: ${data.errorId.slice(0, 8)})`;
  }

  return message;
};

const showErrorToast = (error: AxiosError<ApiErrorResponse>): void => {
  if (axios.isCancel(error)) return;
  if (error.config?.skipErrorToast) return;

  const message = getApiErrorMessage(error);
  // id dene se same message ke duplicate toast nahi aate
  toast.error(message, { id: message });
};

// ======================================================
// TOKEN REFRESH
// ======================================================

let refreshPromise: Promise<string> | null = null;

const refreshAccessToken = async (): Promise<string> => {
  // Plain axios: apne interceptors se bachne ke liye (infinite loop na ho).
  // Cookie ko API ke cross-origin refresh request ke saath bhejna zaroori hai.
  const response = await axios.post<AuthResponse>(
    `${API_BASE_URL}${API_ENDPOINTS.refresh}`,
    null,
    { headers: { 'Content-Type': 'application/json' }, withCredentials: true },
  );

  if (!response.data.accessToken) {
    throw new Error('Refresh response did not contain an access token.');
  }

  tokenStorage.setSession(response.data);
  return response.data.accessToken;
};

// Kai requests ek saath 401 paayein to refresh sirf ek baar chalta hai
const getRefreshedToken = (): Promise<string> => {
  if (!refreshPromise) {
    const refreshAcrossTabs = (): Promise<string> => {
      // Refresh tokens rotate on the server. Serialize refreshes across tabs so
      // two tabs cannot submit the same cookie and trigger reuse detection.
      if (typeof navigator !== 'undefined' && navigator.locks) {
        return navigator.locks.request('muktacapital-auth-refresh', { mode: 'exclusive' }, refreshAccessToken);
      }
      return refreshAccessToken();
    };

    refreshPromise = refreshAcrossTabs()
      .catch((error: unknown) => {
        // A transient network / server / rate-limit failure must not log the user out.
        if (axios.isAxiosError(error) && error.response?.status === HTTP_STATUS.unauthorized) {
          handleSessionExpired();
        }
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

/** Restore the base browser session in a fresh tab using the HttpOnly refresh cookie. */
export const restoreBaseSession = (): Promise<string> => getRefreshedToken();

// ======================================================
// REQUEST INTERCEPTOR
// ======================================================

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = tokenStorage.getAccessToken();
    if (token && !config.headers.has('Authorization')) {
      setAuthorizationHeader(config, token);
    }
    return config;
  },
  (error: unknown) => Promise.reject(error),
);

// ======================================================
// RESPONSE INTERCEPTOR
// ======================================================

api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as RetryableRequest | undefined;

    // 401 ke alawa har error: message toast mein dikhao
    if (error.response?.status !== HTTP_STATUS.unauthorized || !originalRequest) {
      showErrorToast(error);
      return Promise.reject(error);
    }

    // Login/register ka 401 = galat credentials, backend ka message dikhao
    const url = originalRequest.url ?? '';
    if (NO_REFRESH_URLS.some((path) => url.includes(path))) {
      showErrorToast(error);
      return Promise.reject(error);
    }

    // Retry ke baad bhi 401 aaya: message dikhao
    if (originalRequest._retry) {
      showErrorToast(error);
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    try {
      const newToken = await getRefreshedToken();
      setAuthorizationHeader(originalRequest, newToken);
      // Retry fail hua to ye wapas isi interceptor se guzrega aur toast dikhega
      return api(originalRequest);
    } catch (refreshError: unknown) {
      // Session expired toast getRefreshedToken mein already dikh chuka hai
      return Promise.reject(refreshError);
    }
  },
);

export default api;

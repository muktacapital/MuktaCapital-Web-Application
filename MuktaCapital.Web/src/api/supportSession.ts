const STORAGE_KEY = 'mc_support_session';

export interface SupportSessionData {
  sessionId: string;
  token: string;
  expiresAtUtc: string;
  user: { userId: string; fullName: string; role: string };
  business: { id: string; name: string; code: string };
}

type Listener = () => void;

const listeners = new Set<Listener>();

const isExpired = (data: SupportSessionData): boolean =>
  new Date(data.expiresAtUtc).getTime() <= Date.now();

const load = (): SupportSessionData | null => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SupportSessionData;
    return isExpired(data) ? null : data;
  } catch {
    return null;
  }
};

let current: SupportSessionData | null = load();

const emit = (): void => {
  listeners.forEach((listener) => listener());
};

export const supportSession = {
  get: (): SupportSessionData | null => current,

  isActive: (): boolean => current !== null,

  // Expire ho chuka ho to null: kabhi Super Admin ke token par wapas nahi girta
  getToken: (): string | null => (current && !isExpired(current) ? current.token : null),

  set: (data: SupportSessionData): void => {
    current = data;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    emit();
  },

  clear: (): void => {
    current = null;
    sessionStorage.removeItem(STORAGE_KEY);
    emit();
  },

  subscribe: (listener: Listener): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
const STORAGE_KEY = 'mc_support_sessions';

export interface SupportSessionData {
  sessionId: string;
  parentSessionId: string | null;
  token: string;
  expiresAtUtc: string;
  user: { userId: string; fullName: string; role: string };
  business: { id: string; name: string; code: string };
  /** Business-level session mein null, kisi user ke roop mein kholne par us user ki id */
  targetUserId: string | null;
}

type Listener = () => void;

const listeners = new Set<Listener>();

const isExpired = (data: SupportSessionData): boolean =>
  new Date(data.expiresAtUtc).getTime() <= Date.now();

const load = (): readonly SupportSessionData[] => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw) as SupportSessionData[];
    // Koi ek bhi expire ho chuka ho to poora stack bekaar
    return parsed.length > 0 && parsed.every((item) => !isExpired(item)) ? parsed : [];
  } catch {
    return [];
  }
};

// Snapshot references tabhi badalte hain jab data badle (useSyncExternalStore ke liye zaroori)
let stack: readonly SupportSessionData[] = load();
let top: SupportSessionData | null = stack.length > 0 ? stack[stack.length - 1] : null;

const commit = (next: readonly SupportSessionData[]): void => {
  if (next.length === 0 && stack.length === 0) return;

  stack = next;
  top = next.length > 0 ? next[next.length - 1] : null;

  if (next.length > 0) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } else {
    sessionStorage.removeItem(STORAGE_KEY);
  }

  listeners.forEach((listener) => listener());
};

export const supportSession = {
  /** Sabse upar wala session (jo abhi chal raha hai) */
  get: (): SupportSessionData | null => top,

  /** Poora stack: [business, user?] */
  getStack: (): readonly SupportSessionData[] => stack,

  isActive: (): boolean => top !== null,

  // Expire ho chuka ho to null: kabhi Super Admin ke apne token par wapas nahi girta
  getToken: (): string | null => (top && !isExpired(top) ? top.token : null),

  push: (data: SupportSessionData): void => commit([...stack, data]),

  pop: (): void => commit(stack.slice(0, -1)),

  clear: (): void => commit([]),

  subscribe: (listener: Listener): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
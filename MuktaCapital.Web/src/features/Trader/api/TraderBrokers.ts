// src/pages/trader/TraderBrokers.ts
// Trader ka "Brokers" module: abhi STATIC data. Koi API nahi.
//
// Idea: page (TraderBrokers.tsx) sirf neeche ke async functions ko bulata hai. Abhi ye functions
// memory ke dummy data par chalte hain. API aane par bas inki body badlo (api.get / api.post ...),
// function ke naam, arguments aur return type wahi rakho: tab .tsx mein kuch nahi badlega.
//
// API ke liye suggestion (endpoint ke naam apne hisaab se badal lena):
//   listBrokerAccounts       GET    /api/trader/brokers
//   listBrokerActivity       GET    /api/trader/brokers/activity
//   addBrokerAccount         POST   /api/trader/brokers
//   reconnectBrokerAccount   POST   /api/trader/brokers/{id}/reconnect
//   testBrokerConnection     POST   /api/trader/brokers/{id}/test
//   setPrimaryBroker         PATCH  /api/trader/brokers/{id}/primary
//   disconnectBrokerAccount  DELETE /api/trader/brokers/{id}
//
// SECURITY: API key/secret sirf bhejne ke liye hain (AddBrokerRequest). Response mein kabhi wapas nahi
// aate, aur backend par encrypt karke rakhne chahiye. Browser mein (localStorage waghera) kabhi save mat karna.

import { BROKERS, type BrokerInfo } from "./TraderDashboard";

export { BROKERS };
export type { BrokerInfo };

// ======================================================
// TYPES
// ======================================================

export type BrokerStatus = 'Connected' | 'SessionExpired' | 'Disconnected' | 'Error';

export interface BrokerAccount {
  id: string;
  brokerId: string;
  /** Broker ka client / user ID */
  clientId: string;
  /** Terminal par account ka poora naam. null = login wale user ka naam dikhao */
  terminalFullName: string | null;
  status: BrokerStatus;
  /** Trading engine pehle isi broker par order bhejta hai */
  isPrimary: boolean;
  connectedAtUtc: string;
  lastLoginAtUtc: string | null;
  /** Bharat ke zyadatar brokers ka token roz expire hota hai: tab dobara login (reconnect) chahiye */
  sessionExpiresAtUtc: string | null;
  availableFunds: number | null;
  lastError: string | null;
}

export type BrokerActivityType = 'Connected' | 'Reconnected' | 'SessionExpired' | 'LoginFailed' | 'Disconnected';

export interface BrokerActivity {
  id: string;
  brokerId: string;
  clientId: string;
  type: BrokerActivityType;
  message: string;
  atUtc: string;
}

/** Naya broker jodte waqt bhejne wala data. Secret kabhi wapas nahi aata. */
export interface AddBrokerRequest {
  brokerId: string;
  clientId: string;
  apiKey: string;
  apiSecret: string;
}

export interface TestConnectionResult {
  ok: boolean;
  message: string;
  latencyMs: number;
}

// Backend ki limits (jo asli API par lagengi, unka andaza)
export const BROKER_LIMITS = {
  clientIdMin: 3,
  clientIdMax: 30,
  keyMin: 6,
  keyMax: 200,
} as const;

// ======================================================
// STATIC DATA (memory mein; page refresh par wapas shuru)
// ======================================================

const delay = (ms = 250) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const hoursFromNow = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();

const clone = <T>(value: T): T => structuredClone(value);

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

let accountsDb: BrokerAccount[] = [
  {
    id: 'acc-1',
    brokerId: 'zerodha',
    clientId: 'ZX4821',
    terminalFullName: null,
    status: 'Connected',
    isPrimary: true,
    connectedAtUtc: hoursFromNow(-24 * 7),
    lastLoginAtUtc: hoursFromNow(-3),
    sessionExpiresAtUtc: hoursFromNow(9),
    availableFunds: 245830.5,
    lastError: null,
  },
  {
    id: 'acc-2',
    brokerId: 'dhan',
    clientId: 'DH7305',
    terminalFullName: null,
    status: 'Connected',
    isPrimary: false,
    connectedAtUtc: hoursFromNow(-24 * 3),
    lastLoginAtUtc: hoursFromNow(-1),
    sessionExpiresAtUtc: hoursFromNow(23),
    availableFunds: 98450,
    lastError: null,
  },
  {
    id: 'acc-3',
    brokerId: 'upstox',
    clientId: 'UP2290',
    terminalFullName: null,
    status: 'SessionExpired',
    isPrimary: false,
    connectedAtUtc: hoursFromNow(-24 * 12),
    lastLoginAtUtc: hoursFromNow(-26),
    sessionExpiresAtUtc: hoursFromNow(-2),
    availableFunds: null,
    lastError: null,
  },
  {
    id: 'acc-4',
    brokerId: 'angelone',
    clientId: 'AN5512',
    terminalFullName: null,
    status: 'Error',
    isPrimary: false,
    connectedAtUtc: hoursFromNow(-24 * 2),
    lastLoginAtUtc: hoursFromNow(-5),
    sessionExpiresAtUtc: null,
    availableFunds: null,
    lastError: 'Login failed: invalid TOTP. Please reconnect.',
  },
];

let activityDb: BrokerActivity[] = [
  {
    id: 'act-1',
    brokerId: 'dhan',
    clientId: 'DH7305',
    type: 'Reconnected',
    message: 'Session renewed.',
    atUtc: hoursFromNow(-1),
  },
  {
    id: 'act-2',
    brokerId: 'zerodha',
    clientId: 'ZX4821',
    type: 'Reconnected',
    message: 'Session renewed.',
    atUtc: hoursFromNow(-3),
  },
  {
    id: 'act-3',
    brokerId: 'angelone',
    clientId: 'AN5512',
    type: 'LoginFailed',
    message: 'Invalid TOTP.',
    atUtc: hoursFromNow(-5),
  },
  {
    id: 'act-4',
    brokerId: 'upstox',
    clientId: 'UP2290',
    type: 'SessionExpired',
    message: 'Daily session ended. Reconnect to continue trading.',
    atUtc: hoursFromNow(-2),
  },
  {
    id: 'act-5',
    brokerId: 'dhan',
    clientId: 'DH7305',
    type: 'Connected',
    message: 'Broker added.',
    atUtc: hoursFromNow(-24 * 3),
  },
];

const pushActivity = (a: Pick<BrokerAccount, 'brokerId' | 'clientId'>, type: BrokerActivityType, message: string) => {
  activityDb = [
    { id: makeId('act'), brokerId: a.brokerId, clientId: a.clientId, type, message, atUtc: new Date().toISOString() },
    ...activityDb,
  ].slice(0, 50);
};

const findAccount = (id: string): BrokerAccount => {
  const account = accountsDb.find((a) => a.id === id);
  if (!account) throw new Error('Broker account not found.');
  return account;
};

// ======================================================
// "API" FUNCTIONS (abhi static; aage inhi mein API call lagegi)
// ======================================================

export const listBrokerAccounts = async (): Promise<BrokerAccount[]> => {
  await delay();
  return clone(accountsDb);
};

export const listBrokerActivity = async (): Promise<BrokerActivity[]> => {
  await delay();
  return clone(activityDb);
};

export const addBrokerAccount = async (req: AddBrokerRequest): Promise<BrokerAccount> => {
  await delay(500);

  const clientId = req.clientId.trim().toUpperCase();

  if (!BROKERS.some((b) => b.id === req.brokerId)) throw new Error('Please choose a broker.');
  if (clientId.length < BROKER_LIMITS.clientIdMin || clientId.length > BROKER_LIMITS.clientIdMax)
    throw new Error(`Client ID must be ${BROKER_LIMITS.clientIdMin} to ${BROKER_LIMITS.clientIdMax} characters.`);
  if (req.apiKey.trim().length < BROKER_LIMITS.keyMin) throw new Error('Please enter a valid API key.');
  if (req.apiSecret.trim().length < BROKER_LIMITS.keyMin) throw new Error('Please enter a valid API secret.');
  if (accountsDb.some((a) => a.brokerId === req.brokerId && a.clientId === clientId))
    throw new Error('This broker account is already added.');

  const account: BrokerAccount = {
    id: makeId('acc'),
    brokerId: req.brokerId,
    clientId,
    terminalFullName: null,
    status: 'Connected',
    isPrimary: !accountsDb.some((a) => a.isPrimary), // pehla broker apne aap primary
    connectedAtUtc: new Date().toISOString(),
    lastLoginAtUtc: new Date().toISOString(),
    sessionExpiresAtUtc: hoursFromNow(16),
    availableFunds: Math.round(Math.random() * 300000 * 100) / 100,
    lastError: null,
  };

  accountsDb = [...accountsDb, account];
  pushActivity(account, 'Connected', 'Broker added.');
  return clone(account);
};

// Session khatam ya error ke baad dobara login
export const reconnectBrokerAccount = async (id: string): Promise<BrokerAccount> => {
  await delay(600);
  const account = findAccount(id);

  account.status = 'Connected';
  account.lastError = null;
  account.lastLoginAtUtc = new Date().toISOString();
  account.sessionExpiresAtUtc = hoursFromNow(16);
  account.availableFunds ??= Math.round(Math.random() * 200000 * 100) / 100;

  pushActivity(account, 'Reconnected', 'Session renewed.');
  return clone(account);
};

export const testBrokerConnection = async (id: string): Promise<TestConnectionResult> => {
  await delay(500);
  const account = findAccount(id);
  const latencyMs = 80 + Math.floor(Math.random() * 220);

  if (account.status === 'Connected') return { ok: true, message: 'Connection is healthy.', latencyMs };

  return {
    ok: false,
    message: account.status === 'SessionExpired' ? 'Session expired. Please reconnect.' : (account.lastError ?? 'Not connected.'),
    latencyMs,
  };
};

export const setPrimaryBroker = async (id: string): Promise<BrokerAccount> => {
  await delay();
  const target = findAccount(id);
  if (target.status !== 'Connected') throw new Error('Only a connected broker can be primary.');

  accountsDb.forEach((a) => {
    a.isPrimary = a.id === id;
  });
  return clone(target);
};

export const disconnectBrokerAccount = async (id: string): Promise<void> => {
  await delay();
  const account = findAccount(id);

  accountsDb = accountsDb.filter((a) => a.id !== id);
  pushActivity(account, 'Disconnected', 'Broker removed.');

  // Primary hat gaya to koi aur connected broker primary ban jaye
  if (account.isPrimary) {
    const next = accountsDb.find((a) => a.status === 'Connected');
    if (next) next.isPrimary = true;
  }
};
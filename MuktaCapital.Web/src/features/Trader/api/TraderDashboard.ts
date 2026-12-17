// src/pages/trader/TraderDashboard.data.ts
// Trader dashboard ka STATIC data. Abhi koi API nahi: sab kuch dummy hai.
// API aane par is file ki jagah api/TraderDashboard.ts bana kar yahi types use kar lena.

export type BrokerAccent = 'indigo' | 'emerald' | 'sky' | 'amber' | 'rose' | 'violet';

export interface BrokerInfo {
  id: string;
  /** Card par dikhne wala naam */
  name: string;
  /** Broker ke terminal/app ka naam */
  terminal: string;
  /** Card ka rang (TraderDashboard.css ke .atm-card--<accent> se match) */
  accent: BrokerAccent;
}

export interface ConnectedBroker {
  id: string;
  brokerId: string;
  /**
   * Broker terminal par account ka poora naam.
   * null = abhi login wale user ka naam dikhao (API aane tak). API aane par broker ka asli naam yahan aayega.
   */
  terminalFullName: string | null;
  clientId: string;
  connectedAtUtc: string;
  sessionActive: boolean;
}

// Saare brokers jo "Add broker" dabane par dikhte hain
export const BROKERS: readonly BrokerInfo[] = [
  { id: 'zerodha', name: 'Zerodha', terminal: 'Kite', accent: 'sky' },
  { id: 'upstox', name: 'Upstox', terminal: 'Upstox Pro', accent: 'violet' },
  { id: 'angelone', name: 'Angel One', terminal: 'SmartAPI', accent: 'amber' },
  { id: 'dhan', name: 'Dhan', terminal: 'Dhan', accent: 'emerald' },
  { id: 'fyers', name: 'Fyers', terminal: 'Fyers Web', accent: 'indigo' },
  { id: '5paisa', name: '5paisa', terminal: '5paisa', accent: 'rose' },
  { id: 'aliceblue', name: 'Alice Blue', terminal: 'ANT', accent: 'sky' },
  { id: 'shoonya', name: 'Shoonya', terminal: 'Shoonya', accent: 'emerald' },
  { id: 'kotakneo', name: 'Kotak Neo', terminal: 'Kotak Neo', accent: 'rose' },
  { id: 'groww', name: 'Groww', terminal: 'Groww', accent: 'violet' },
  { id: 'navia', name: 'Navia', terminal: 'Navia', accent: 'indigo' },
  { id: 'iifl', name: 'IIFL', terminal: 'IIFL Markets', accent: 'amber' },
];

// Page khulte hi do broker pehle se jude hue dikhte hain
export const INITIAL_CONNECTED: ConnectedBroker[] = [
  {
    id: 'acc-1',
    brokerId: 'zerodha',
    terminalFullName: null,
    clientId: 'ZX4821',
    connectedAtUtc: '2026-12-10T04:30:00Z',
    sessionActive: true,
  },
  {
    id: 'acc-2',
    brokerId: 'dhan',
    terminalFullName: null,
    clientId: 'DH7305',
    connectedAtUtc: '2026-12-14T09:15:00Z',
    sessionActive: true,
  },
];

// Client ID ke aakhri 4 akshar hi dikhte hain: "•••• •••• 4821"
export const maskClientId = (clientId: string): string => {
  const tail = clientId.slice(-4).padStart(4, '•');
  return `•••• •••• ${tail}`;
};

// "Add broker" mein kisi broker par click karne par dummy account banta hai
export const makeDemoAccount = (broker: BrokerInfo): ConnectedBroker => ({
  id: `acc-${Date.now()}`,
  brokerId: broker.id,
  terminalFullName: null,
  clientId: `${broker.id.slice(0, 2).toUpperCase()}${Math.floor(1000 + Math.random() * 9000)}`,
  connectedAtUtc: new Date().toISOString(),
  sessionActive: true,
});
// src/api/TraderDashboard.ts  (purani TraderDashboard.data.ts ki jagah)
// Dashboard ke API calls aur helpers. Broker ke asli calls './TraderBrokers' mein hain.
import {
  connectBroker,
  disconnectBrokerAccount,
  listBrokerAccounts,
  listBrokerCatalog,
  type BrokerAccount,
  type BrokerCatalogItem,
} from './TraderBrokers';

export { connectBroker, disconnectBrokerAccount };
export type { BrokerAccount, BrokerCatalogItem };

export type BrokerAccent = 'indigo' | 'emerald' | 'sky' | 'amber' | 'rose' | 'violet';

const ACCENTS: BrokerAccent[] = ['indigo', 'emerald', 'sky', 'amber', 'rose', 'violet'];

// Backend rang nahi deta, isliye broker code se ek fixed rang chunte hain
export const accentFor = (code: string): BrokerAccent =>
  ACCENTS[Array.from(code).reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % ACCENTS.length];

// Client ID ke aakhri 4 akshar hi dikhte hain: "•••• •••• 4821"
export const maskClientId = (clientId: string): string => {
  const tail = clientId.slice(-4).padStart(4, '•');
  return `•••• •••• ${tail}`;
};

// Dono calls alag-alag settle hote hain, taaki ek fail ho to doosra dikhe
export const loadDashboard = () => Promise.allSettled([listBrokerAccounts(), listBrokerCatalog()]);
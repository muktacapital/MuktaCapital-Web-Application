// src/api/TraderBrokers.ts
// Trader ke broker accounts: dekho, connect, badlo, active/inactive, disconnect.
// Sirf API calls aur types. NOTE: `./api` ko apni axios file ke path se badal lena
// (jisme `export default api` aur `export const API_BASE_URL` hai).

import api, { API_BASE_URL } from "../../../api/axiosClient";


const ACCOUNTS_URL = '/api/broker-accounts';

// NOTE: broker catalog (naam, logo, kaun se credential fields) ka endpoint mujhe nahi dikha.
// Ye andaza hai: apne catalog controller ke route se badal lena. Response BrokerCatalogItemDto ki list honi chahiye.
const CATALOG_URL = '/api/brokers';

// ======================================================
// CONSTANTS
// ======================================================

// Broker ka status (catalog mein): backend ke BrokerStatuses se match
export const BROKER_CATALOG_STATUS = {
  Active: 'Active',
  Maintenance: 'Maintenance',
  ComingSoon: 'ComingSoon',
} as const;

// Account ka status: backend ke BrokerAccountStatuses se match.
// Page anjaan status se bhi bina toote chalta hai (naam ko padhne layak bana kar dikhata hai).
export const ACCOUNT_STATUS = {
  Pending: 'Pending',
  Connected: 'Connected',
  Disabled: 'Disabled',
} as const;

export const LABEL_MAX_LENGTH = 100;

// ======================================================
// TYPES (backend DTOs se match)
// ======================================================

export interface BrokerCredentialField {
  key: string;
  label: string;
  required: boolean;
  isSecret: boolean;
  helpText: string | null;
  maxLength: number | null;
}

export interface MyBrokerAccountSummary {
  accountId: string;
  label: string | null;
  clientCode: string | null;
  status: string;
  isActive: boolean;
}

export interface BrokerCatalogItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  status: string;
  statusMessage: string | null;
  supportsLiveTrading: boolean;
  supportsMarketData: boolean;
  supportsHistoricalData: boolean;
  websiteUrl: string | null;
  requiresCredentials: boolean;
  credentialFields: BrokerCredentialField[];
  myAccounts: MyBrokerAccountSummary[];
}

/** Secret ya encrypted data yahan kabhi nahi aata, sirf field ke naam (configuredFields). */
export interface BrokerAccount {
  id: string;
  brokerId: string;
  brokerCode: string;
  brokerName: string;
  logoUrl: string | null;
  label: string | null;
  clientCode: string | null;
  status: string;
  statusMessage: string | null;
  isActive: boolean;
  configuredFields: string[];
  tokenExpiresAtUtc: string | null;
  lastConnectedAtUtc: string | null;
  lastVerifiedAtUtc: string | null;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

/** credentials: schema ke key ke hisaab se, jaise { clientId: "AB1234", apiKey: "...", apiSecret: "..." } */
export interface ConnectBrokerRequest {
  brokerId: string;
  label?: string | null;
  credentials?: Record<string, string> | null;
}

/** label null = jaisa tha. credentials mein jo keys bhejo wahi badalti hain; secret khali = purani value. */
export interface UpdateBrokerAccountRequest {
  label?: string | null;
  credentials?: Record<string, string> | null;
}

// ======================================================
// HELPERS
// ======================================================

/** Backend relative logo URL deta hai (jaise /api/...): use poora URL bana do */
export const resolveLogoUrl = (url: string | null | undefined): string | null => {
  if (!url) return null;
  return /^https?:\/\//i.test(url) ? url : `${API_BASE_URL}${url}`;
};

// ======================================================
// API CALLS
// ======================================================

// Saare brokers jo connect kiye ja sakte hain, unke credential fields ke saath
export const listBrokerCatalog = async (): Promise<BrokerCatalogItem[]> => {
  const { data } = await api.get<BrokerCatalogItem[]>(CATALOG_URL);
  return data;
};

// Mere apne broker accounts (plain list, paging nahi)
export const listBrokerAccounts = async (): Promise<BrokerAccount[]> => {
  const { data } = await api.get<BrokerAccount[]>(ACCOUNTS_URL);
  return data;
};

export const getBrokerAccount = async (id: string): Promise<BrokerAccount> => {
  const { data } = await api.get<BrokerAccount>(`${ACCOUNTS_URL}/${id}`);
  return data;
};

// Broker chuno aur uske fields bharkar connect karo (naya account Pending se shuru hota hai)
export const connectBroker = async (body: ConnectBrokerRequest): Promise<BrokerAccount> => {
  const { data } = await api.post<BrokerAccount>(ACCOUNTS_URL, body);
  return data;
};

// Label ya credentials badlo. Credentials badalne par account dobara verify hone tak Pending rehta hai.
export const updateBrokerAccount = async (
  id: string,
  body: UpdateBrokerAccountRequest,
): Promise<BrokerAccount> => {
  const { data } = await api.put<BrokerAccount>(`${ACCOUNTS_URL}/${id}`, body);
  return data;
};

export const setBrokerAccountActive = async (id: string, isActive: boolean): Promise<BrokerAccount> => {
  const { data } = await api.patch<BrokerAccount>(`${ACCOUNTS_URL}/${id}/active`, { isActive });
  return data;
};

// Disconnect: credentials hamesha ke liye mit jate hain. 204 No Content.
export const disconnectBrokerAccount = async (id: string): Promise<void> => {
  await api.delete(`${ACCOUNTS_URL}/${id}`);
};
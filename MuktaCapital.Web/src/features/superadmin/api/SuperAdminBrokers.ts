// src/api/SuperAdminBrokers.ts
// Super Admin: brokers ka catalog manage karo (banao, badlo, hatao, status, logo, business access).
// Sirf API calls aur types. NOTE: `./api` ko apni axios file ke path se badal lena
// (jisme `export default api` aur `export const API_BASE_URL` hai).

import api, { API_BASE_URL } from "../../../api/axiosClient";

const BASE = '/api/superadmin/brokers';

// ======================================================
// CONSTANTS
// ======================================================

// Backend ke BrokerStatuses se match
export const BROKER_STATUS = {
  Active: 'Active',
  Maintenance: 'Maintenance',
  ComingSoon: 'ComingSoon',
} as const;

export type BrokerStatus = (typeof BROKER_STATUS)[keyof typeof BROKER_STATUS];

export const BROKER_STATUS_OPTIONS: readonly BrokerStatus[] = [
  BROKER_STATUS.Active,
  BROKER_STATUS.Maintenance,
  BROKER_STATUS.ComingSoon,
];

// Backend ka protected "paper" broker: ise band ya delete nahi kar sakte.
// NOTE: value BrokerCodes.Paper se match karo. Ye sirf UI ka hint hai, asli rok backend karta hai.
export const PAPER_BROKER_CODE = 'PAPER';

// Backend ki limits (SuperAdminBrokerService se)
export const BROKER_LIMITS = {
  codePattern: /^[A-Z][A-Z0-9_]{1,29}$/,
  nameMin: 2,
  nameMax: 100,
  descriptionMax: 500,
  statusMessageMax: 300,
  displayOrderMax: 9999,
  websiteMax: 300,
  logoMaxBytes: 512 * 1024,
  logoTypes: ['image/png', 'image/jpeg', 'image/webp'],
} as const;

// ======================================================
// TYPES (backend DTOs se match)
// ======================================================

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface BrokerCredentialField {
  key: string;
  label: string;
  required: boolean;
  isSecret: boolean;
  helpText: string | null;
  maxLength: number | null;
}

export interface BrokerListItem {
  id: string;
  code: string;
  name: string;
  status: string;
  isActive: boolean;
  isAvailableToAll: boolean;
  displayOrder: number;
  logoUrl: string | null;
  accountCount: number;
  createdAtIst: string;
}

export interface BrokerDetail {
  id: string;
  code: string;
  name: string;
  description: string | null;
  status: string;
  statusMessage: string | null;
  isActive: boolean;
  isAvailableToAll: boolean;
  displayOrder: number;
  supportsLiveTrading: boolean;
  supportsMarketData: boolean;
  supportsHistoricalData: boolean;
  websiteUrl: string | null;
  logoUrl: string | null;
  credentialFields: BrokerCredentialField[];
  createdAtIst: string;
  updatedAtIst: string | null;
}

export interface BrokerBusinessAccess {
  businessId: string;
  businessName: string;
  businessCode: string;
  isEnabled: boolean;
}

/** Update: code nahi badalta. Create: code zaroori. */
export interface SaveBrokerRequest {
  name: string;
  description?: string | null;
  status?: string | null;
  statusMessage?: string | null;
  isActive?: boolean | null;
  isAvailableToAll?: boolean | null;
  displayOrder?: number | null;
  supportsLiveTrading?: boolean | null;
  supportsMarketData?: boolean | null;
  supportsHistoricalData?: boolean | null;
  websiteUrl?: string | null;
  credentialFields?: BrokerCredentialField[] | null;
}

export interface CreateBrokerRequest extends SaveBrokerRequest {
  code: string;
}

export interface ListBrokersParams {
  search?: string;
  status?: string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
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

export const listBrokers = async (params: ListBrokersParams = {}): Promise<PagedResult<BrokerListItem>> => {
  const { data } = await api.get<PagedResult<BrokerListItem>>(BASE, {
    params: {
      search: params.search || undefined,
      status: params.status || undefined,
      isActive: params.isActive,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
    },
  });
  return data;
};

export const getBroker = async (id: string): Promise<BrokerDetail> => {
  const { data } = await api.get<BrokerDetail>(`${BASE}/${id}`);
  return data;
};

export const createBroker = async (body: CreateBrokerRequest): Promise<BrokerDetail> => {
  const { data } = await api.post<BrokerDetail>(BASE, body);
  return data;
};

// Broker ki details aur credential fields badlo (code nahi badalta)
export const updateBroker = async (id: string, body: SaveBrokerRequest): Promise<BrokerDetail> => {
  const { data } = await api.put<BrokerDetail>(`${BASE}/${id}`, body);
  return data;
};

export const setBrokerActive = async (id: string, isActive: boolean): Promise<BrokerDetail> => {
  const { data } = await api.patch<BrokerDetail>(`${BASE}/${id}/active`, { isActive });
  return data;
};

// Status: Active, Maintenance ya ComingSoon (message ke saath)
export const setBrokerStatus = async (
  id: string,
  status: BrokerStatus,
  statusMessage?: string | null,
): Promise<BrokerDetail> => {
  const { data } = await api.patch<BrokerDetail>(`${BASE}/${id}/status`, {
    status,
    statusMessage: statusMessage?.trim() || null,
  });
  return data;
};

// Soft delete: 204 No Content. Kisi ka account juda ho to backend mana karta hai.
export const deleteBroker = async (id: string): Promise<void> => {
  await api.delete(`${BASE}/${id}`);
};

// Logo: form-data mein "file" (PNG, JPEG ya WEBP, maximum 512 KB)
export const uploadBrokerLogo = async (id: string, file: File): Promise<BrokerDetail> => {
  const form = new FormData();
  form.append('file', file);

  const { data } = await api.post<BrokerDetail>(`${BASE}/${id}/logo`, form, {
    // axios FormData ke liye boundary khud laga deta hai
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const removeBrokerLogo = async (id: string): Promise<BrokerDetail> => {
  const { data } = await api.delete<BrokerDetail>(`${BASE}/${id}/logo`);
  return data;
};

// Kin businesses ko ye broker diya gaya hai (jab "available to all" band ho)
export const listBrokerBusinessAccess = async (id: string): Promise<BrokerBusinessAccess[]> => {
  const { data } = await api.get<BrokerBusinessAccess[]>(`${BASE}/${id}/businesses`);
  return data;
};

// Kisi business ko broker do ya wapas lo. Updated poori list wapas aati hai.
export const setBrokerBusinessAccess = async (
  id: string,
  businessId: string,
  isEnabled: boolean,
): Promise<BrokerBusinessAccess[]> => {
  const { data } = await api.put<BrokerBusinessAccess[]>(`${BASE}/${id}/businesses/${businessId}`, { isEnabled });
  return data;
};
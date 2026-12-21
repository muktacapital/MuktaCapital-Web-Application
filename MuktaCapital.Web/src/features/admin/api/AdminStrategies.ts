import api from "../../../api/axiosClient";


const BASE = '/api/admin/strategies';

// ======================================================
// CONSTANTS
// ======================================================

// Backend StrategyStatuses ke string values se match karna chahiye
export const STRATEGY_STATUS = {
  Draft: 'Draft',
  PendingApproval: 'PendingApproval',
  Approved: 'Approved',
  Rejected: 'Rejected',
} as const;

export const STATUS_FILTER_OPTIONS = [
  STRATEGY_STATUS.Draft,
  STRATEGY_STATUS.PendingApproval,
  STRATEGY_STATUS.Approved,
  STRATEGY_STATUS.Rejected,
] as const;

// ======================================================
// TYPES (backend DTOs se match)
// ======================================================

export type StrategyParameters = Record<string, unknown>;

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface StrategyTypeDto {
  code: string;
  displayName: string;
  description: string;
  defaultParameters: StrategyParameters;
}

export interface StrategyListItem {
  id: string;
  name: string;
  strategyType: string;
  status: string;
  isActive: boolean;
  version: number;
  defaultSymbol: string | null;
  createdByName: string;
  createdAtIst: string;
  updatedAtIst: string | null;
  submittedAtIst: string | null;
  reviewedAtIst: string | null;
  assignedCount: number;
}

export interface StrategyDetail {
  id: string;
  name: string;
  description: string | null;
  strategyType: string;
  parameters: StrategyParameters;
  defaultSymbol: string | null;
  timeFrame: string | null;
  status: string;
  isActive: boolean;
  version: number;
  createdByName: string;
  createdAtIst: string;
  updatedAtIst: string | null;
  submittedAtIst: string | null;
  reviewedByName: string | null;
  reviewedAtIst : string | null;
  reviewComment: string | null;
  reviewerTestedVersion: number | null;
  reviewerTestedAtIst: string | null;
}

// Create aur update dono ke liye
export interface SaveStrategyRequest {
  name: string;
  description?: string | null;
  strategyType: string;
  parameters?: StrategyParameters | null;
  defaultSymbol?: string | null;
  timeFrame?: string | null;
}

export interface ListStrategiesParams {
  search?: string;
  status?: string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
}

// ======================================================
// API CALLS
// ======================================================

export const getStrategyTypes = async (): Promise<StrategyTypeDto[]> => {
  const { data } = await api.get<StrategyTypeDto[]>(`${BASE}/types`);
  return data;
};

export const listStrategies = async (
  params: ListStrategiesParams = {},
): Promise<PagedResult<StrategyListItem>> => {
  const { data } = await api.get<PagedResult<StrategyListItem>>(BASE, {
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

export const getStrategy = async (id: string): Promise<StrategyDetail> => {
  const { data } = await api.get<StrategyDetail>(`${BASE}/${id}`);
  return data;
};

export const createStrategy = async (body: SaveStrategyRequest): Promise<StrategyDetail> => {
  const { data } = await api.post<StrategyDetail>(BASE, body);
  return data;
};

export const updateStrategy = async (
  id: string,
  body: SaveStrategyRequest,
): Promise<StrategyDetail> => {
  const { data } = await api.put<StrategyDetail>(`${BASE}/${id}`, body);
  return data;
};

// Soft delete: 204 No Content
export const deleteStrategy = async (id: string): Promise<void> => {
  await api.delete(`${BASE}/${id}`);
};

// Draft ya Rejected -> PendingApproval (Super Admin ke approval ke liye)
export const submitStrategy = async (id: string): Promise<StrategyDetail> => {
  const { data } = await api.post<StrategyDetail>(`${BASE}/${id}/submit`);
  return data;
};

// PendingApproval -> Draft
export const withdrawStrategy = async (id: string): Promise<StrategyDetail> => {
  const { data } = await api.post<StrategyDetail>(`${BASE}/${id}/withdraw`);
  return data;
};

// Active sirf Approved strategy ho sakti hai
export const setStrategyActive = async (
  id: string,
  isActive: boolean,
): Promise<StrategyDetail> => {
  const { data } = await api.patch<StrategyDetail>(`${BASE}/${id}/active`, { isActive });
  return data;
};
// src/api/SuperAdminStrategies.ts
// Super Admin: saari strategies dekho, test karo, force active/inactive karo.
// Sirf API calls. Types AdminStrategies.ts aur StrategyTest.ts se aate hain.

import api from "../../../../../api/axiosClient";
import type { StrategyDetail, StrategyListItem } from "../../../../admin/api/AdminStrategies";
import type { StrategyTestRequest, StrategyTestResult } from "../../../../admin/api/StrategyTest";
import type { PagedResult } from "../../../api/superAdminApi";


const BASE = '/api/superadmin/strategies';
const TEST_TIMEOUT_MS = 120_000;

export interface SuperAdminListParams {
  search?: string;
  status?: string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
}

export const listAllStrategies = async (
  params: SuperAdminListParams = {},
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

export const getStrategyAsSuperAdmin = async (id: string): Promise<StrategyDetail> => {
  const { data } = await api.get<StrategyDetail>(`${BASE}/${id}`);
  return data;
};

// Force active / inactive (active sirf Approved strategy ho sakti hai)
export const setStrategyActiveAsSuperAdmin = async (
  id: string,
  isActive: boolean,
): Promise<StrategyDetail> => {
  const { data } = await api.patch<StrategyDetail>(`${BASE}/${id}/active`, { isActive });
  return data;
};

// Test chalane par backend is version ka "reviewer test" record kar leta hai (approval ke liye)
export const testStrategyAsSuperAdmin = async (
  id: string,
  body: StrategyTestRequest,
): Promise<StrategyTestResult> => {
  const { data } = await api.post<StrategyTestResult>(`${BASE}/${id}/test`, body, {
    timeout: TEST_TIMEOUT_MS,
  });
  return data;
};
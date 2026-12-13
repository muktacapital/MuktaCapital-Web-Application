// src/api/StrategyApprovals.ts
// Super Admin: approval queue, approve, reject. Sirf API calls.

import api from "../../../../../api/axiosClient";
import type { PagedResult, StrategyDetail, StrategyListItem } from "../../../../admin/api/AdminStrategies";


const BASE = '/api/superadmin/strategy-approvals';

// Backend ke rules: reject mein comment zaroori (kam se kam 5 akshar), comment max 1000
export const MIN_REJECT_COMMENT = 5;
export const MAX_COMMENT = 1000;

export interface ApprovalQueueParams {
  search?: string;
  page?: number;
  pageSize?: number;
}

// Approval ka intezaar karti strategies
export const listPendingStrategies = async (
  params: ApprovalQueueParams = {},
): Promise<PagedResult<StrategyListItem>> => {
  const { data } = await api.get<PagedResult<StrategyListItem>>(BASE, {
    params: {
      search: params.search || undefined,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
    },
  });
  return data;
};

export const approveStrategy = async (
  id: string,
  comment?: string | null,
): Promise<StrategyDetail> => {
  const { data } = await api.post<StrategyDetail>(`${BASE}/${id}/approve`, {
    comment: comment?.trim() || null,
  });
  return data;
};

export const rejectStrategy = async (id: string, comment: string): Promise<StrategyDetail> => {
  const { data } = await api.post<StrategyDetail>(`${BASE}/${id}/reject`, {
    comment: comment.trim(),
  });
  return data;
};
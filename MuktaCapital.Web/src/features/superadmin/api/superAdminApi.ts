import api from "../../../api/axiosClient";

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface BusinessListItem {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
  userCount: number;
  traderCount: number;
  createdAtUtc: string;
}

export interface BusinessUser {
  userId: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAtUtc: string;
}

export interface BusinessDetail {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
  createdAtUtc: string;
  users: BusinessUser[];
}

export interface SupportSessionResponse {
  sessionId: string;
  accessToken: string;
  expiresAtUtc: string;
  user: { userId: string; fullName: string; role: string };
  business: { id: string; name: string; code: string };
}

export const searchBusinesses = async (
  params: { search?: string; page: number; pageSize: number },
  signal?: AbortSignal,
): Promise<PagedResult<BusinessListItem>> => {
  const response = await api.get<PagedResult<BusinessListItem>>('/api/superadmin/businesses', {
    params,
    signal,
  });
  return response.data;
};

export const getBusiness = async (
  businessId: string,
  signal?: AbortSignal,
): Promise<BusinessDetail> => {
  const response = await api.get<BusinessDetail>(`/api/superadmin/businesses/${businessId}`, { signal });
  return response.data;
};

export const enterBusiness = async (
  businessId: string,
  reason: string,
): Promise<SupportSessionResponse> => {
  const response = await api.post<SupportSessionResponse>(
    `/api/superadmin/businesses/${businessId}/enter`,
    { reason },
  );
  return response.data;
};

export const endSupportSession = async (sessionId: string): Promise<void> => {
  // Fail ho to bhi user ko bahar nikalna hai, isliye toast nahi
  await api.post(`/api/superadmin/support-sessions/${sessionId}/end`, null, { skipErrorToast: true });
};
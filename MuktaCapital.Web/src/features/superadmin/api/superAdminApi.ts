import api from '../../../api/axiosClient';
import type { SupportSessionData } from '../../../api/supportSession';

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
  parentSessionId: string | null;
  accessToken: string;
  expiresAtUtc: string;
  user: { userId: string; fullName: string; role: string };
  business: { id: string; name: string; code: string };
  targetUserId: string | null;
}

export const toSupportSessionData = (response: SupportSessionResponse): SupportSessionData => ({
  sessionId: response.sessionId,
  parentSessionId: response.parentSessionId,
  token: response.accessToken,
  expiresAtUtc: response.expiresAtUtc,
  user: response.user,
  business: response.business,
  targetUserId: response.targetUserId,
});

const bearer = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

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

/** Business ke andar kisi user ke roop mein kholo. token = business-level session ka token. */
export const viewAsUser = async (
  userId: string,
  token: string,
): Promise<SupportSessionResponse> => {
  const response = await api.post<SupportSessionResponse>(
    '/api/support/view-as',
    { userId },
    bearer(token),
  );
  return response.data;
};

/** Abhi ka support session khatam. token na do to abhi ka (sabse upar wala) token use hota hai. */
export const endCurrentSupportSession = async (token?: string): Promise<void> => {
  await api.post('/api/support/end', null, {
    skipErrorToast: true,
    ...(token ? bearer(token) : {}),
  });
};
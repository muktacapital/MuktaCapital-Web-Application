// src/api/UserManagement.ts
// Admin: apne Trader aur Viewer users ko dekho, naam/email badlo, active/inactive karo, role badlo.
// Sirf API calls. NOTE: `./api` ko apni axios file ke path se badal lena (jisme `export default api` hai).
import api from '../../../api/axiosClient';
import type { PagedResult } from './AdminStrategies';

const BASE = '/api/admin/users';

// ======================================================
// CONSTANTS & TYPES (backend DTOs se match)
// ======================================================

// Backend sirf "Trader" ya "Viewer" manage karne deta hai
export const MANAGED_ROLES = ['Trader', 'Viewer'] as const;
export type ManagedRole = (typeof MANAGED_ROLES)[number];

export interface ManagedUser {
  userId: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  businessId: string | null;
  createdAtIst: string;
}

export interface ListUsersParams {
  search?: string;
  role?: string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
}

// Backend ki limits (UserManagementService se)
export const USER_LIMITS = {
  fullNameMin: 2,
  fullNameMax: 200,
  emailMax: 256,
} as const;

// ======================================================
// API CALLS
// ======================================================

export const listUsers = async (params: ListUsersParams = {}): Promise<PagedResult<ManagedUser>> => {
  const { data } = await api.get<PagedResult<ManagedUser>>(BASE, {
    params: {
      search: params.search || undefined,
      role: params.role || undefined,
      isActive: params.isActive,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
    },
  });
  return data;
};

export const getUser = async (id: string): Promise<ManagedUser> => {
  const { data } = await api.get<ManagedUser>(`${BASE}/${id}`);
  return data;
};

// Naam aur email badlo
export const updateUser = async (
  id: string,
  body: { fullName: string; email: string },
): Promise<ManagedUser> => {
  const { data } = await api.put<ManagedUser>(`${BASE}/${id}`, body);
  return data;
};

// Inactive karne par user ke sessions band ho jate hain
export const setUserStatus = async (id: string, isActive: boolean): Promise<ManagedUser> => {
  const { data } = await api.patch<ManagedUser>(`${BASE}/${id}/status`, { isActive });
  return data;
};

// Role badalne par user ke sessions band ho jate hain (dobara login karna padega)
export const changeUserRole = async (id: string, role: ManagedRole): Promise<ManagedUser> => {
  const { data } = await api.patch<ManagedUser>(`${BASE}/${id}/role`, { role });
  return data;
};
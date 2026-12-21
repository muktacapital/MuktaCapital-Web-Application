


import api from "../../../../../api/axiosClient";
import type { PagedResult } from "../../../api/superAdminApi";

export interface AdminDto {
  userId: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAtIst: string;
}

export interface CreateAdminRequest {
  email: string;
  fullName: string;
  password: string;
}

export interface UpdateAdminRequest {
  email: string;
  fullName: string;
}

export interface SetAdminStatusRequest {
  isActive: boolean;
}

// ======================================================
// API ENDPOINTS
// ======================================================

const BASE_URL = "/api/AdminManagement";

export const ADMIN_ENDPOINTS = {
  list: `${BASE_URL}/list`,
  create: `${BASE_URL}/admins/Create`,
  getById: (adminId: string) => `${BASE_URL}/admins/${adminId}`,
  update: (adminId: string) => `${BASE_URL}/admins/${adminId}`,
  setStatus: (adminId: string) =>
    `${BASE_URL}/admins/${adminId}/status`,
} as const;

// ======================================================
// ADMIN MANAGEMENT API
// ======================================================

export const adminManagementApi = {

  list: async (
    params: { search?: string; page: number; pageSize: number },
    signal?: AbortSignal,
  ): Promise<PagedResult<AdminDto>> => {
    const response = await api.get<PagedResult<AdminDto>>(ADMIN_ENDPOINTS.list, {
      params,
      signal,
    });
    return response.data;
  },
  // --------------------------------------------------
  // CREATE ADMIN
  // POST: /api/AdminManagement/admins/Create
  // --------------------------------------------------

  create: async (
    request: CreateAdminRequest
  ): Promise<AdminDto> => {
    const response = await api.post<AdminDto>(
      ADMIN_ENDPOINTS.create,
      request
    );

    return response.data;
  },

  // --------------------------------------------------
  // GET ADMIN BY ID
  // GET: /api/AdminManagement/admins/{adminId}
  // --------------------------------------------------

  getById: async (
    adminId: string
  ): Promise<AdminDto> => {
    const response = await api.get<AdminDto>(
      ADMIN_ENDPOINTS.getById(adminId)
    );

    return response.data;
  },

  // --------------------------------------------------
  // UPDATE ADMIN
  // PUT: /api/AdminManagement/admins/{adminId}
  // --------------------------------------------------

  update: async (
    adminId: string,
    request: UpdateAdminRequest
  ): Promise<AdminDto> => {
    const response = await api.put<AdminDto>(
      ADMIN_ENDPOINTS.update(adminId),
      request
    );

    return response.data;
  },

  // --------------------------------------------------
  // ACTIVATE / DEACTIVATE ADMIN
  // PATCH: /api/AdminManagement/admins/{adminId}/status
  // --------------------------------------------------

  setStatus: async (
    adminId: string,
    request: SetAdminStatusRequest
  ): Promise<AdminDto> => {
    const response = await api.patch<AdminDto>(
      ADMIN_ENDPOINTS.setStatus(adminId),
      request
    );

    return response.data;
  },

};

export default adminManagementApi;

import api, { API_ENDPOINTS, type AuthResponse } from '../../../api/axiosClient';

export interface RegisterPayload {
  email: string;
  fullName: string;
  businessName: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export const registerUser = async (
  payload: RegisterPayload,
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>(API_ENDPOINTS.register, payload);
  return response.data;
};

export const loginUser = async (payload: LoginPayload): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>(API_ENDPOINTS.login, payload);
  return response.data;
};

export const logoutUser = async (refreshToken: string): Promise<void> => {
  // Logout fail ho to bhi user ko bahar nikalna hai, isliye toast nahi
  await api.post(API_ENDPOINTS.logout, { refreshToken }, { skipErrorToast: true });
};
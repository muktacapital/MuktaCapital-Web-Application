// src/api/TraderMyStrategies.ts
// Trader ki apni strategies: banao, badlo, hatao, active karo, test karo. Sirf API calls.

import api from "../../../api/axiosClient";
import type { SaveStrategyRequest, StrategyParameters, StrategyTypeDto } from "../../admin/api/AdminStrategies";
import type { StrategyTestRequest, StrategyTestResult } from "../../admin/api/StrategyTest";


const BASE = '/api/trader/my-strategies';
const TEST_TIMEOUT_MS = 120_000;

export interface MyStrategy {
  id: string;
  name: string;
  description: string | null;
  strategyType: string;
  parameters: StrategyParameters;
  defaultSymbol: string | null;
  timeFrame: string | null;
  isActive: boolean;
  createdAtIst: string;
  updatedAtIst: string | null;
}

export const getMyStrategyTypes = async (): Promise<StrategyTypeDto[]> => {
  const { data } = await api.get<StrategyTypeDto[]>(`${BASE}/types`);
  return data;
};

// Plain array milta hai (paging nahi)
export const listMyStrategies = async (): Promise<MyStrategy[]> => {
  const { data } = await api.get<MyStrategy[]>(BASE);
  return data;
};

export const getMyStrategy = async (id: string): Promise<MyStrategy> => {
  const { data } = await api.get<MyStrategy>(`${BASE}/${id}`);
  return data;
};

export const createMyStrategy = async (body: SaveStrategyRequest): Promise<MyStrategy> => {
  const { data } = await api.post<MyStrategy>(BASE, body);
  return data;
};

export const updateMyStrategy = async (id: string, body: SaveStrategyRequest): Promise<MyStrategy> => {
  const { data } = await api.put<MyStrategy>(`${BASE}/${id}`, body);
  return data;
};

// Soft delete: 204 No Content. Active strategy delete nahi hoti.
export const deleteMyStrategy = async (id: string): Promise<void> => {
  await api.delete(`${BASE}/${id}`);
};

export const setMyStrategyActive = async (id: string, isActive: boolean): Promise<MyStrategy> => {
  const { data } = await api.patch<MyStrategy>(`${BASE}/${id}/active`, { isActive });
  return data;
};

export const testMyOwnStrategy = async (
  id: string,
  body: StrategyTestRequest,
): Promise<StrategyTestResult> => {
  const { data } = await api.post<StrategyTestResult>(`${BASE}/${id}/test`, body, {
    timeout: TEST_TIMEOUT_MS,
  });
  return data;
};
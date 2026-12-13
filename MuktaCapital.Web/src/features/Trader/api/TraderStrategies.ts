// src/api/TraderStrategies.ts
// Trader: Super Admin ki approve ki hui (aur Admin ki active ki hui) strategies dekho aur test karo.
// Sirf API calls.

import api from "../../../api/axiosClient";
import type { StrategyParameters } from "../../admin/api/AdminStrategies";
import type { StrategyTestRequest, StrategyTestResult } from "../../admin/api/StrategyTest";



const BASE = '/api/trader/strategies';
const TEST_TIMEOUT_MS = 120_000;

export interface TraderStrategy {
  id: string;
  name: string;
  description: string | null;
  strategyType: string;
  parameters: StrategyParameters;
  defaultSymbol: string | null;
  timeFrame: string | null;
  approvedAtUtc: string | null;
}

// Plain array milta hai (paging nahi)
export const listApprovedStrategies = async (): Promise<TraderStrategy[]> => {
  const { data } = await api.get<TraderStrategy[]>(BASE);
  return data;
};

export const getApprovedStrategy = async (id: string): Promise<TraderStrategy> => {
  const { data } = await api.get<TraderStrategy>(`${BASE}/${id}`);
  return data;
};

export const testApprovedStrategy = async (
  id: string,
  body: StrategyTestRequest, 
): Promise<StrategyTestResult> => {
  const { data } = await api.post<StrategyTestResult>(`${BASE}/${id}/test`, body, {
    timeout: TEST_TIMEOUT_MS,
  });
  return data;
};
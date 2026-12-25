import api from '../../../api/axiosClient';
import type { PaperOrder, PaperTradingStatus } from './PaperTrading';

export type TradingMode = 1 | 2; // 1 = Paper, 2 = Live

export interface TradingModeState {
  tradingMode: TradingMode;
  selectedBrokerAccountId: string | null;
  brokerCode: string | null;
  brokerName: string | null;
}

export const getTradingMode = async (): Promise<TradingModeState> =>
  (await api.get<TradingModeState>('/api/trader/trading-mode')).data;

export const getTraderOrders = async (): Promise<PaperOrder[]> =>
  (await api.get<PaperOrder[]>('/api/trader/orders')).data;

export const getTraderPortfolio = async (): Promise<PaperTradingStatus> =>
  (await api.get<PaperTradingStatus>('/api/trader/portfolio')).data;

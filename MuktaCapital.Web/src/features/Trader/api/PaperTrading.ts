import api from '../../../api/axiosClient';

const ROOT = '/api/trader/paper-trading';

export interface PaperPosition {
  symbol: string;
  exchange: string;
  quantity: number;
  averagePrice: number;
  realizedPnl: number;
}

export interface PaperTradingStatus {
  portfolioId: string;
  isEnabled: boolean;
  startingBalance: number;
  cashBalance: number;
  positionCost: number;
  realizedPnl: number;
  positions: PaperPosition[];
}

export interface PaperOrder {
  id: string;
  clientOrderId: string;
  symbol: string;
  exchange: string;
  side: number;
  type: number;
  status: number;
  quantity: number;
  filledQuantity: number;
  averagePrice: number | null;
  rejectReason: string | null;
  createdAtIst: string;
}

export interface PlacePaperOrderRequest {
  clientOrderId: string;
  symbol: string;
  exchange: string;
  side: number;
  type: number;
  quantity: number;
  price: number;
}

export const getPaperTradingStatus = async (): Promise<PaperTradingStatus> =>
  (await api.get<PaperTradingStatus>(ROOT)).data;

export const setPaperTradingEnabled = async (isEnabled: boolean): Promise<PaperTradingStatus> =>
  (await api.patch<PaperTradingStatus>(`${ROOT}/enabled`, { isEnabled })).data;

export const listPaperOrders = async (): Promise<PaperOrder[]> =>
  (await api.get<PaperOrder[]>(`${ROOT}/orders`)).data;

export const placePaperOrder = async (request: PlacePaperOrderRequest): Promise<PaperOrder> =>
  (await api.post<PaperOrder>(`${ROOT}/orders`, request)).data;

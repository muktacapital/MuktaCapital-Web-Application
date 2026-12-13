// src/api/StrategyTest.ts
// Strategy test (backtest) ke liye sirf API aur types.
// Strategy list/get AdminStrategies.ts se aata hai.

import api from "../../../api/axiosClient";


// Backtest mein kabhi kabhi zyada candles aur time lag sakta hai
const TEST_TIMEOUT_MS = 120_000;

// ======================================================
// TYPES (backend DTOs se match)
// ======================================================

export interface CandleInput {
  timestampUtc: string; // ISO
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StrategyTestRequest {
  symbol?: string | null;
  fromUtc?: string | null;
  toUtc?: string | null;
  candles?: CandleInput[] | null; // na bhejo to saved market data use hota hai
  initialCapital?: number | null;
  quantity?: number | null;
  commissionPerOrder?: number | null;
  slippageBps?: number | null;
}

export interface StrategyTestTrade {
  entryTimeUtc: string;
  entryPrice: number;
  exitTimeUtc: string;
  exitPrice: number;
  quantity: number;
  pnl: number;
}

export interface StrategyTestResult {
  strategyName: string;
  symbol: string;
  candleCount: number;
  initialCapital: number;
  finalCapital: number;
  totalPnl: number;
  returnPercent: number;
  totalTrades: number;
  winningTrades: number;
  winRatePercent: number;
  maxDrawdownPercent: number;
  trades: StrategyTestTrade[];
}

// ======================================================
// API CALL
// ======================================================

export const testStrategy = async (
  id: string,
  body: StrategyTestRequest,
): Promise<StrategyTestResult> => {
  const { data } = await api.post<StrategyTestResult>(`/api/admin/strategies/${id}/test`, body, {
    timeout: TEST_TIMEOUT_MS,
  });
  return data;
};

// ======================================================
// CSV HELPER: "timestamp,open,high,low,close,volume" lines ko candles mein badalna
// Header line ho to skip ho jati hai.
// ======================================================

export const parseCandlesCsv = (text: string): { candles: CandleInput[]; error?: string } => {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const candles: CandleInput[] = [];

  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(/[,\t;]/).map((p) => p.trim());

    // Pehli line header ho sakti hai
    if (i === 0 && Number.isNaN(Date.parse(parts[0]))) continue;

    if (parts.length < 5) return { candles: [], error: `Line ${i + 1}: expected timestamp,open,high,low,close,volume.` };

    const ts = new Date(parts[0]);
    const [open, high, low, close] = parts.slice(1, 5).map(Number);
    const volume = parts[5] ? Number(parts[5]) : 0;

    if (Number.isNaN(ts.getTime()) || [open, high, low, close, volume].some(Number.isNaN)) {
      return { candles: [], error: `Line ${i + 1}: invalid date or number.` };
    }

    candles.push({ timestampUtc: ts.toISOString(), open, high, low, close, volume });
  }

  return { candles };
};
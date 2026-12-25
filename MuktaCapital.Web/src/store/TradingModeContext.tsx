import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getTradingMode, type TradingModeState } from '../features/Trader/api/TradingMode';
import { useAuth } from './useAuth';

interface TradingModeContextValue {
  mode: TradingModeState | null;
  loading: boolean;
  setMode: (mode: TradingModeState) => void;
}

const TradingModeContext = createContext<TradingModeContextValue | null>(null);

export function TradingModeProvider({ children }: { children: ReactNode }) {
  const { user, supportSession } = useAuth();
  const isRealTrader = !supportSession && user?.role?.toLowerCase() === 'trader';
  const [mode, setMode] = useState<TradingModeState | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (!isRealTrader) {
      setMode(null);
      setLoading(false);
      return () => { active = false; };
    }

    setLoading(true);
    getTradingMode()
      .then((nextMode) => { if (active) setMode(nextMode); })
      .catch(() => { if (active) setMode(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isRealTrader, user?.userId]);

  const value = useMemo(() => ({ mode, loading, setMode }), [mode, loading]);
  return <TradingModeContext.Provider value={value}>{children}</TradingModeContext.Provider>;
}

export function useTradingMode() {
  const context = useContext(TradingModeContext);
  if (!context) throw new Error('useTradingMode must be used inside <TradingModeProvider>.');
  return context;
}

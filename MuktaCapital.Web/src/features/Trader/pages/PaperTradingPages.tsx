import { useCallback, useEffect, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { ArrowDownLeft, ArrowUpRight, Loader2, RefreshCw, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateTime } from '../../../lib/format';
import { listBrokerAccounts, type BrokerAccount } from '../api/TraderBrokers';
import {
  getPaperTradingStatus,
  placePaperOrder,
  type PaperOrder,
  type PaperTradingStatus,
} from '../api/PaperTrading';
import { getTraderOrders, getTraderPortfolio } from '../api/TradingMode';
import { useTradingMode } from '../../../store/TradingModeContext';

const money = (value: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 2,
}).format(value);

const card = 'rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900';
const field = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

export function PaperOrdersPage() {
  const [status, setStatus] = useState<PaperTradingStatus | null>(null);
  const [orders, setOrders] = useState<PaperOrder[]>([]);
  const [liveAccounts, setLiveAccounts] = useState<BrokerAccount[]>([]);
  const { mode, loading: modeLoading } = useTradingMode();
  const isPaperMode = mode ? mode.tradingMode === 1 : null;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [symbol, setSymbol] = useState('');
  const [exchange, setExchange] = useState('NSE');
  const [side, setSide] = useState(1);
  const [quantity, setQuantity] = useState('1');
  const [price, setPrice] = useState('');

  const refresh = useCallback(async () => {
    try {
      if (isPaperMode === null) return;
      if (isPaperMode) {
        const nextStatus = await getPaperTradingStatus();
        setStatus(nextStatus);
        setOrders(await getTraderOrders());
      } else {
        setStatus(null);
        setOrders([]);
        setLiveAccounts(await listBrokerAccounts());
      }
    } catch {
      toast.error('Paper trading data load nahi hua.');
    } finally {
      setLoading(false);
    }
  }, [isPaperMode]);

  useEffect(() => {
    void refresh();
    window.addEventListener('paper-trading-mode-changed', refresh);
    return () => window.removeEventListener('paper-trading-mode-changed', refresh);
  }, [refresh]);

  if (isPaperMode === null) {
    return <main className="mx-auto max-w-7xl p-4 sm:p-6">{modeLoading ? <Loader2 className="mx-auto animate-spin text-slate-400" /> : <div className={card}>Trading mode load nahi hua. Page refresh karke dobara try karein.</div>}</main>;
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const clientOrderId = globalThis.crypto?.randomUUID?.() ?? `paper-${Date.now()}`;
      const result = await placePaperOrder({
        clientOrderId,
        symbol: symbol.trim().toUpperCase(),
        exchange,
        side,
        type: 1,
        quantity: Number(quantity),
        price: Number(price),
      });
      if (result.status === 6) toast.error(result.rejectReason ?? 'Order rejected.');
      else toast.success(`Paper order ${result.status === 4 ? 'filled' : 'submitted'}.`);
      await refresh();
    } catch {
      // Axios interceptor already shows the backend error.
    } finally {
      setSubmitting(false);
    }
  };

  if (!loading && isPaperMode === false) {
    const activeAccounts = liveAccounts.filter((account) => account.isActive && account.status === 'Connected');
    return (
      <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
        <header><h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Orders</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Live broker mode</p></header>
        <section className={`${card} space-y-3`}>
          {activeAccounts.length === 0 ? <p className="text-sm text-slate-600 dark:text-slate-300">Paper Trading OFF hai. Live orders dekhne ke liye pehle broker connect karein.</p> : <>
            <p className="font-medium text-slate-800 dark:text-slate-200">Connected broker{activeAccounts.length > 1 ? 's' : ''}</p>
            <div className="flex flex-wrap gap-2">{activeAccounts.map((account) => <span key={account.id} className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-200">{account.brokerName}{account.label ? ` · ${account.label}` : ''}</span>)}</div>
            <p className="text-sm text-amber-700 dark:text-amber-300">Live order history endpoint abhi backend mein available nahi hai.</p>
          </>}
        </section>
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Paper orders</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Virtual market orders only. Price is the reference fill price.</p>
      </header>

      <section className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-center gap-3">
          <Wallet className="text-indigo-600 dark:text-indigo-400" />
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Virtual cash</p>
            <p className="font-semibold text-slate-900 dark:text-slate-100">{status ? money(status.cashBalance) : '—'}</p>
          </div>
          <span className={`ml-3 rounded-full px-2.5 py-1 text-xs font-semibold ${status?.isEnabled ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
            Paper {status?.isEnabled ? 'ON' : 'OFF'}
          </span>
        </div>
        <Link to="/trader/portfolio" className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">View portfolio</Link>
      </section>

      <form onSubmit={(event) => void submit(event)} className={`${card} grid gap-4 sm:grid-cols-2 lg:grid-cols-6`}>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Symbol
          <input className={field} value={symbol} onChange={(e) => setSymbol(e.target.value)} placeholder="RELIANCE" required maxLength={50} />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Exchange
          <select className={field} value={exchange} onChange={(e) => setExchange(e.target.value)}><option>NSE</option><option>BSE</option></select>
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Side
          <select className={field} value={side} onChange={(e) => setSide(Number(e.target.value))}><option value={1}>Buy</option><option value={2}>Sell</option></select>
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Quantity
          <input className={field} type="number" min="1" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Reference price (₹)
          <input className={field} type="number" min="0.01" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
        </label>
        <div className="flex items-end">
          <button type="submit" disabled={!status?.isEnabled || submitting} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
            {submitting ? <Loader2 size={16} className="animate-spin" /> : side === 1 ? <ArrowUpRight size={16} /> : <ArrowDownLeft size={16} />}
            Place {side === 1 ? 'buy' : 'sell'}
          </button>
        </div>
        {!status?.isEnabled && <p className="text-xs text-amber-700 dark:text-amber-300 sm:col-span-2 lg:col-span-6">Dashboard se Paper Trading ON karke order place karein.</p>}
      </form>

      <section className={card}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Order history</h2>
          <button type="button" onClick={() => void refresh()} disabled={loading} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800" aria-label="Refresh orders"><RefreshCw size={16} /></button>
        </div>
        {loading ? <Loader2 className="mx-auto animate-spin text-slate-400" /> : orders.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No paper orders yet.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm">
            <thead className="text-xs uppercase text-slate-500"><tr><th className="pb-3">Time</th><th>Symbol</th><th>Side</th><th>Qty</th><th>Fill price</th><th>Status</th></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{orders.map((order) => <tr key={order.id}>
              <td className="py-3 text-slate-500">{formatDateTime(order.createdAtIst)}</td><td className="font-medium text-slate-900 dark:text-slate-100">{order.symbol} <span className="text-xs text-slate-500">{order.exchange}</span></td>
              <td className={order.side === 1 ? 'text-emerald-600' : 'text-rose-600'}>{order.side === 1 ? 'BUY' : 'SELL'}</td><td>{order.filledQuantity}/{order.quantity}</td><td>{order.averagePrice == null ? '—' : money(order.averagePrice)}</td>
              <td><span title={order.rejectReason ?? undefined} className={`rounded-full px-2 py-1 text-xs font-medium ${order.status === 4 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300'}`}>{order.status === 4 ? 'Filled' : order.status === 6 ? 'Rejected' : `Status ${order.status}`}</span></td>
            </tr>)}</tbody>
          </table></div>
        )}
      </section>
    </main>
  );
}

export function PaperPortfolioPage() {
  const [status, setStatus] = useState<PaperTradingStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [liveAccounts, setLiveAccounts] = useState<BrokerAccount[]>([]);
  const { mode, loading: modeLoading } = useTradingMode();
  const isPaperMode = mode ? mode.tradingMode === 1 : null;
  const refresh = useCallback(async () => {
    try {
      if (isPaperMode === null) return;
      if (isPaperMode) {
        setStatus(await getTraderPortfolio());
        setLiveAccounts([]);
      } else {
        setStatus(null);
        setLiveAccounts(await listBrokerAccounts());
      }
    }
    catch { toast.error('Portfolio load nahi hua.'); }
    finally { setLoading(false); }
  }, [isPaperMode]);
  useEffect(() => {
    void refresh();
    window.addEventListener('paper-trading-mode-changed', refresh);
    return () => window.removeEventListener('paper-trading-mode-changed', refresh);
  }, [refresh]);

  if (isPaperMode === null) {
    return <main className="mx-auto max-w-7xl p-4 sm:p-6">{modeLoading ? <Loader2 className="mx-auto animate-spin text-slate-400" /> : <div className={card}>Trading mode load nahi hua. Page refresh karke dobara try karein.</div>}</main>;
  }

  if (!loading && isPaperMode === false) {
    const activeAccounts = liveAccounts.filter((account) => account.isActive && account.status === 'Connected');
    return (
      <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
        <header><h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Portfolio</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Live broker mode</p></header>
        <section className={`${card} space-y-3`}>
          {activeAccounts.length === 0 ? <p className="text-sm text-slate-600 dark:text-slate-300">Paper Trading OFF hai. Live portfolio dekhne ke liye pehle broker connect karein.</p> : <>
            <p className="font-medium text-slate-800 dark:text-slate-200">Connected broker{activeAccounts.length > 1 ? 's' : ''}</p>
            <div className="flex flex-wrap gap-2">{activeAccounts.map((account) => <span key={account.id} className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-200">{account.brokerName}{account.label ? ` · ${account.label}` : ''}</span>)}</div>
            <p className="text-sm text-amber-700 dark:text-amber-300">The live portfolio endpoint is not yet available in the backend.</p>
          </>}
        </section>
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      <header><h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Paper portfolio</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Virtual cash and open positions.</p></header>
      {loading ? <Loader2 className="mx-auto animate-spin text-slate-400" /> : !status ? <div className={card}>Portfolio load nahi hua.</div> : <>
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[['Paper mode', status.isEnabled ? 'ON' : 'OFF'], ['Starting balance', money(status.startingBalance)], ['Cash available', money(status.cashBalance)], ['Position cost', money(status.positionCost)], ['Realized P&L', money(status.realizedPnl)]].map(([label, value]) => <article key={label} className={card}><p className="text-sm text-slate-500 dark:text-slate-400">{label}</p><p className="mt-2 text-xl font-semibold text-slate-900 dark:text-slate-100">{value}</p></article>)}
        </section>
        <section className={card}>
          <h2 className="mb-4 font-semibold text-slate-900 dark:text-slate-100">Open positions</h2>
          {status.positions.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No open paper positions.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[540px] text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr><th className="pb-3">Symbol</th><th>Quantity</th><th>Average price</th><th>Position cost</th><th>Realized P&L</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{status.positions.map((position) => <tr key={`${position.exchange}-${position.symbol}`}><td className="py-3 font-medium text-slate-900 dark:text-slate-100">{position.symbol} <span className="text-xs text-slate-500">{position.exchange}</span></td><td>{position.quantity}</td><td>{money(position.averagePrice)}</td><td>{money(position.averagePrice * position.quantity)}</td><td className={position.realizedPnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{money(position.realizedPnl)}</td></tr>)}</tbody></table></div>}
        </section>
      </>}
    </main>
  );
}

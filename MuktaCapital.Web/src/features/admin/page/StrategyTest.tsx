// src/pages/admin/StrategyTest.tsx
// Route: /admin/strategies/:id/test  (aur chaho to /admin/strategies/test bina id ke)
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, FlaskConical, Loader2, Play, TrendingDown, TrendingUp } from 'lucide-react';
import { listStrategies, type StrategyListItem } from '../api/AdminStrategies';
import { parseCandlesCsv, testStrategy, type StrategyTestRequest, type StrategyTestResult } from '../api/StrategyTest';

type DataSource = 'saved' | 'csv';

const inr = (n: number) =>
  n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

const toNumberOrNull = (v: string): number | null => {
  if (v.trim() === '') return null;
  const n = Number(v);
  return Number.isNaN(n) ? NaN : n;
};

export default function StrategyTest() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [strategies, setStrategies] = useState<StrategyListItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [selectedId, setSelectedId] = useState(id ?? '');

  const [source, setSource] = useState<DataSource>('saved');
  const [symbol, setSymbol] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [csv, setCsv] = useState('');

  const [initialCapital, setInitialCapital] = useState('100000');
  const [quantity, setQuantity] = useState('1');
  const [commission, setCommission] = useState('0');
  const [slippage, setSlippage] = useState('0');

  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<StrategyTestResult | null>(null);

  // Admin ki saari strategies (kisi bhi status ki) test ke liye
  useEffect(() => {
    listStrategies({ page: 1, pageSize: 100 })
      .then((res) => setStrategies(res.items))
      .catch(() => undefined)
      .finally(() => setLoadingList(false));
  }, []);

  const selected = useMemo(
    () => strategies.find((s) => s.id === selectedId),
    [strategies, selectedId],
  );

  // Strategy badalne par uska default symbol bhar do
  useEffect(() => {
    if (selected?.defaultSymbol) setSymbol(selected.defaultSymbol);
    setResult(null);
  }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSelect = (value: string) => {
    setSelectedId(value);
    navigate(value ? `/admin/strategies/${value}/test` : '/admin/strategies/test', { replace: true });
  };

  const run = async () => {
    if (!selectedId) {
      toast.error('Please choose a strategy.', { id: 't-strategy' });
      return;
    }

    const capital = toNumberOrNull(initialCapital);
    const qty = toNumberOrNull(quantity);
    const comm = toNumberOrNull(commission);
    const slip = toNumberOrNull(slippage);
    if ([capital, qty, comm, slip].some((v) => v !== null && Number.isNaN(v))) {
      toast.error('Test options must be numbers.', { id: 't-opts' });
      return;
    }

    const body: StrategyTestRequest = {
      symbol: symbol.trim() || null,
      initialCapital: capital,
      quantity: qty,
      commissionPerOrder: comm,
      slippageBps: slip,
    };

    if (source === 'csv') {
      const parsed = parseCandlesCsv(csv);
      if (parsed.error) {
        toast.error(parsed.error, { id: 't-csv' });
        return;
      }
      if (parsed.candles.length === 0) {
        toast.error('Paste some candles first.', { id: 't-csv' });
        return;
      }
      body.candles = parsed.candles;
    } else {
      if (!body.symbol) {
        toast.error('Enter a symbol to use saved market data.', { id: 't-symbol' });
        return;
      }
      body.fromUtc = fromDate ? new Date(fromDate).toISOString() : null;
      body.toUtc = toDate ? new Date(`${toDate}T23:59:59Z`).toISOString() : null;
    }

    setRunning(true);
    setResult(null);
    try {
      setResult(await testStrategy(selectedId, body));
    } catch {
      /* toast already */
    } finally {
      setRunning(false);
    }
  };

  const input =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200';
  const label = 'mb-1 block text-sm font-medium text-slate-700';

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      <div>
        <Link
          to="/admin/strategies"
          className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft size={14} /> Back to strategies
        </Link>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900">
          <FlaskConical size={22} className="text-indigo-600" /> Test strategy
        </h1>
        <p className="text-sm text-slate-500">
          Run a strategy on past candles and check the trades, profit and drawdown before you send it for approval.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
        {/* ---------- Left: options ---------- */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          <div>
            <label className={label}>Strategy</label>
            <select
              className={input}
              value={selectedId}
              disabled={loadingList}
              onChange={(e) => onSelect(e.target.value)}
            >
              <option value="">{loadingList ? 'Loading…' : 'Choose a strategy'}</option>
              {strategies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.status === 'PendingApproval' ? 'Pending' : s.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={label}>Candle data</label>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 text-sm">
              {(['saved', 'csv'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSource(s)}
                  className={`rounded-md py-1.5 font-medium transition ${
                    source === s ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {s === 'saved' ? 'Saved market data' : 'Paste candles'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={label}>Symbol</label>
            <input
              className={input}
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              placeholder="e.g. NIFTY"
            />
          </div>

          {source === 'saved' ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label}>From</label>
                <input type="date" className={input} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              </div>
              <div>
                <label className={label}>To</label>
                <input type="date" className={input} value={toDate} onChange={(e) => setToDate(e.target.value)} />
              </div>
              <p className="col-span-2 -mt-1 text-xs text-slate-500">Leave dates empty to use all saved candles.</p>
            </div>
          ) : (
            <div>
              <label className={label}>Candles (CSV)</label>
              <textarea
                className={`${input} font-mono text-xs`}
                rows={8}
                value={csv}
                onChange={(e) => setCsv(e.target.value)}
                placeholder={'timestamp,open,high,low,close,volume\n2025-01-01T09:15:00Z,100,102,99,101,1500'}
              />
              <p className="mt-1 text-xs text-slate-500">One candle per line. Max 50,000 candles.</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
            <div>
              <label className={label}>Initial capital</label>
              <input className={input} type="number" value={initialCapital} onChange={(e) => setInitialCapital(e.target.value)} />
            </div>
            <div>
              <label className={label}>Quantity</label>
              <input className={input} type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </div>
            <div>
              <label className={label}>Commission per order</label>
              <input className={input} type="number" value={commission} onChange={(e) => setCommission(e.target.value)} />
            </div>
            <div>
              <label className={label}>Slippage (bps)</label>
              <input className={input} type="number" value={slippage} onChange={(e) => setSlippage(e.target.value)} />
            </div>
          </div>

          <button
            onClick={() => void run()}
            disabled={running}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {running ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
            {running ? 'Running test…' : 'Run test'}
          </button>
        </div>

        {/* ---------- Right: result ---------- */}
        <div className="min-w-0">
          {!result && !running && (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
              <FlaskConical size={32} className="mb-3 text-slate-300" />
              <p className="font-medium text-slate-700">No results yet</p>
              <p className="text-sm">Choose a strategy and click “Run test”.</p>
            </div>
          )}
          {running && (
            <div className="flex h-full min-h-[300px] items-center justify-center rounded-xl border border-slate-200 bg-white">
              <Loader2 className="animate-spin text-indigo-600" size={28} />
            </div>
          )}
          {result && !running && <ResultView r={result} />}
        </div>
      </div>
    </div>
  );
}

// ======================================================
// RESULT
// ======================================================

function ResultView({ r }: { r: StrategyTestResult }) {
  const profit = r.totalPnl >= 0;

  const stats: { label: string; value: string; tone?: 'good' | 'bad' }[] = [
    { label: 'Total P&L', value: `₹${inr(r.totalPnl)}`, tone: profit ? 'good' : 'bad' },
    { label: 'Return', value: `${r.returnPercent.toFixed(2)}%`, tone: profit ? 'good' : 'bad' },
    { label: 'Final capital', value: `₹${inr(r.finalCapital)}` },
    { label: 'Max drawdown', value: `${r.maxDrawdownPercent.toFixed(2)}%`, tone: 'bad' },
    { label: 'Trades', value: String(r.totalTrades) },
    { label: 'Win rate', value: `${r.winRatePercent.toFixed(1)}% (${r.winningTrades}/${r.totalTrades})` },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        {profit ? <TrendingUp size={16} className="text-emerald-600" /> : <TrendingDown size={16} className="text-rose-600" />}
        <span className="font-medium text-slate-900">{r.strategyName}</span>
        <span>on {r.symbol}</span>
        <span className="text-slate-400">·</span>
        <span>{r.candleCount.toLocaleString('en-IN')} candles</span>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">{s.label}</p>
            <p
              className={`mt-1 text-lg font-semibold ${
                s.tone === 'good' ? 'text-emerald-600' : s.tone === 'bad' ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <EquityCurve r={r} />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-3 text-sm font-medium text-slate-800">Trades</div>
        <div className="max-h-[420px] overflow-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="sticky top-0 bg-slate-50 text-left text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-2">#</th>
                <th className="px-4 py-2">Entry</th>
                <th className="px-4 py-2 text-right">Entry price</th>
                <th className="px-4 py-2">Exit</th>
                <th className="px-4 py-2 text-right">Exit price</th>
                <th className="px-4 py-2 text-right">Qty</th>
                <th className="px-4 py-2 text-right">P&amp;L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {r.trades.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    This strategy made no trades on this data.
                  </td>
                </tr>
              )}
              {r.trades.map((t, i) => (
                <tr key={i}>
                  <td className="px-4 py-2 text-slate-400">{i + 1}</td>
                  <td className="px-4 py-2 text-slate-600">{dateTime(t.entryTimeUtc)}</td>
                  <td className="px-4 py-2 text-right">{inr(t.entryPrice)}</td>
                  <td className="px-4 py-2 text-slate-600">{dateTime(t.exitTimeUtc)}</td>
                  <td className="px-4 py-2 text-right">{inr(t.exitPrice)}</td>
                  <td className="px-4 py-2 text-right">{t.quantity}</td>
                  <td className={`px-4 py-2 text-right font-medium ${t.pnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {t.pnl >= 0 ? '+' : ''}
                    {inr(t.pnl)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// Trade-by-trade capital ka simple SVG curve
function EquityCurve({ r }: { r: StrategyTestResult }) {
  if (r.trades.length === 0) return null;

  const W = 600;
  const H = 160;
  const PAD = 8;

  const values = [r.initialCapital];
  r.trades.forEach((t) => values.push(values[values.length - 1] + t.pnl));

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const x = (i: number) => PAD + (i / (values.length - 1 || 1)) * (W - PAD * 2);
  const y = (v: number) => H - PAD - ((v - min) / range) * (H - PAD * 2);

  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const up = values[values.length - 1] >= values[0];
  const baseY = y(r.initialCapital);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="mb-2 text-sm font-medium text-slate-800">Capital after each trade</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-40 w-full" role="img" aria-label="Capital curve">
        <line x1={PAD} x2={W - PAD} y1={baseY} y2={baseY} stroke="#cbd5e1" strokeDasharray="4 4" />
        <polyline
          points={points}
          fill="none"
          stroke={up ? '#059669' : '#e11d48'}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </svg>
      <div className="mt-1 flex justify-between text-xs text-slate-500">
        <span>Start ₹{inr(values[0])}</span>
        <span>End ₹{inr(values[values.length - 1])}</span>
      </div>
    </div>
  );
}
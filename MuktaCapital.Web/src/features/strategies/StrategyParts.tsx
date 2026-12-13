// src/components/strategy/StrategyParts.tsx
// Super Admin ke dono pages ke shared hisse: StatusBadge, StrategyInfo, StrategyTestPanel
import { useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, CheckCircle2, Loader2, Play } from 'lucide-react';
import { STRATEGY_STATUS, type StrategyDetail } from '../admin/api/AdminStrategies';
import { parseCandlesCsv, type StrategyTestRequest, type StrategyTestResult } from '../admin/api/StrategyTest';

// ======================================================
// HELPERS
// ======================================================

const STATUS_STYLE: Record<string, string> = {
  [STRATEGY_STATUS.Draft]: 'bg-slate-100 text-slate-700 ring-slate-200',
  [STRATEGY_STATUS.PendingApproval]: 'bg-amber-50 text-amber-800 ring-amber-200',
  [STRATEGY_STATUS.Approved]: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  [STRATEGY_STATUS.Rejected]: 'bg-rose-50 text-rose-800 ring-rose-200',
};

export const statusLabel = (s: string) => (s === STRATEGY_STATUS.PendingApproval ? 'Pending approval' : s);

export const formatDateTime = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

const inr = (n: number) =>
  n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const toNumberOrNull = (v: string): number | null => {
  if (v.trim() === '') return null;
  const n = Number(v);
  return Number.isNaN(n) ? NaN : n;
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        STATUS_STYLE[status] ?? STATUS_STYLE[STRATEGY_STATUS.Draft]
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

// ======================================================
// STRATEGY INFO
// ======================================================

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <div className="mt-0.5 text-sm text-slate-900">{children}</div>
    </div>
  );
}

export function StrategyInfo({ s }: { s: StrategyDetail }) {
  const tested = s.reviewerTestedVersion === s.version;
  const params = Object.entries(s.parameters ?? {});

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Field label="Status">
          <StatusBadge status={s.status} />
        </Field>
        <Field label="Live">{s.isActive ? 'Active' : 'Off'}</Field>
        <Field label="Version">v{s.version}</Field>
        <Field label="Type">{s.strategyType}</Field>
        <Field label="Symbol">{s.defaultSymbol ?? '—'}</Field>
        <Field label="Time frame">{s.timeFrame ?? '—'}</Field>
        <Field label="Created by">{s.createdByName}</Field>
        <Field label="Submitted">{formatDateTime(s.submittedAtUtc)}</Field>
        <Field label="Reviewed">
          {s.reviewedAtUtc ? `${s.reviewedByName ?? ''} · ${formatDateTime(s.reviewedAtUtc)}` : '—'}
        </Field>
      </div>

      {s.description && (
        <Field label="Description">
          <p className="whitespace-pre-wrap">{s.description}</p>
        </Field>
      )}

      <div>
        <p className="mb-1 text-xs text-slate-500">Parameters</p>
        {params.length === 0 ? (
          <p className="text-sm text-slate-500">No parameters.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {params.map(([k, v]) => (
              <div key={k} className="rounded-lg bg-slate-50 px-3 py-2">
                <p className="text-xs text-slate-500">{k}</p>
                <p className="text-sm font-medium text-slate-900">{String(v)}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {s.reviewComment && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          <p className="text-xs text-slate-500">Last review comment</p>
          <p className="whitespace-pre-wrap">{s.reviewComment}</p>
        </div>
      )}

      <div
        className={`flex items-center gap-2 rounded-lg p-3 text-sm ${
          tested ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
        }`}
      >
        {tested ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
        {tested
          ? `You tested version ${s.version} on ${formatDateTime(s.reviewerTestedAtUtc)}.`
          : `Version ${s.version} has not been tested by you yet. Run a test below before approving.`}
      </div>
    </div>
  );
}

// ======================================================
// TEST PANEL
// ======================================================

interface TestPanelProps {
  strategyId: string;
  defaultSymbol: string | null;
  runTest: (id: string, body: StrategyTestRequest) => Promise<StrategyTestResult>;
  /** Test safal hone par (jaise detail dobara laane ke liye) */
  onTested?: () => void;
}

export function StrategyTestPanel({ strategyId, defaultSymbol, runTest, onTested }: TestPanelProps) {
  const [source, setSource] = useState<'saved' | 'csv'>('csv');
  const [symbol, setSymbol] = useState(defaultSymbol ?? '');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [csv, setCsv] = useState('');
  const [capital, setCapital] = useState('100000');
  const [quantity, setQuantity] = useState('1');
  const [commission, setCommission] = useState('0');
  const [slippage, setSlippage] = useState('0');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<StrategyTestResult | null>(null);

  const run = async () => {
    const nums = [capital, quantity, commission, slippage].map(toNumberOrNull);
    if (nums.some((n) => n !== null && Number.isNaN(n))) {
      toast.error('Test options must be numbers.', { id: 'tp-opts' });
      return;
    }

    const body: StrategyTestRequest = {
      symbol: symbol.trim() || null,
      initialCapital: nums[0],
      quantity: nums[1],
      commissionPerOrder: nums[2],
      slippageBps: nums[3],
    };

    if (source === 'csv') {
      const parsed = parseCandlesCsv(csv);
      if (parsed.error) return void toast.error(parsed.error, { id: 'tp-csv' });
      if (parsed.candles.length === 0) return void toast.error('Paste some candles first.', { id: 'tp-csv' });
      body.candles = parsed.candles;
    } else {
      if (!body.symbol) return void toast.error('Enter a symbol to use saved market data.', { id: 'tp-sym' });
      body.fromUtc = fromDate ? new Date(fromDate).toISOString() : null;
      body.toUtc = toDate ? new Date(`${toDate}T23:59:59Z`).toISOString() : null;
    }

    setRunning(true);
    setResult(null);
    try {
      setResult(await runTest(strategyId, body));
      onTested?.();
    } catch {
      /* interceptor ne toast dikha diya */
    } finally {
      setRunning(false);
    }
  };

  const input =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200';
  const label = 'mb-1 block text-xs font-medium text-slate-600';

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 p-4">
      <p className="text-sm font-medium text-slate-800">Run a test</p>

      <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 text-sm sm:w-72">
        {(['csv', 'saved'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setSource(s)}
            className={`rounded-md py-1.5 font-medium transition ${
              source === s ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            {s === 'csv' ? 'Paste candles' : 'Saved market data'}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className={label}>Symbol</label>
          <input className={input} value={symbol} onChange={(e) => setSymbol(e.target.value)} placeholder="e.g. NIFTY" />
        </div>
        {source === 'saved' && (
          <>
            <div>
              <label className={label}>From</label>
              <input type="date" className={input} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div>
              <label className={label}>To</label>
              <input type="date" className={input} value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          </>
        )}
      </div>

      {source === 'csv' && (
        <div>
          <label className={label}>Candles (timestamp,open,high,low,close,volume)</label>
          <textarea
            className={`${input} font-mono text-xs`}
            rows={6}
            value={csv}
            onChange={(e) => setCsv(e.target.value)}
            placeholder={'timestamp,open,high,low,close,volume\n2025-01-01T09:15:00Z,100,102,99,101,1500'}
          />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <label className={label}>Initial capital</label>
          <input className={input} type="number" value={capital} onChange={(e) => setCapital(e.target.value)} />
        </div>
        <div>
          <label className={label}>Quantity</label>
          <input className={input} type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </div>
        <div>
          <label className={label}>Commission / order</label>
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
        className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
      >
        {running ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
        {running ? 'Running test…' : 'Run test'}
      </button>

      {result && <TestResultView r={result} />}
    </div>
  );
}

// ======================================================
// RESULT
// ======================================================

function TestResultView({ r }: { r: StrategyTestResult }) {
  const profit = r.totalPnl >= 0;
  const tone = (good: boolean) => (good ? 'text-emerald-600' : 'text-rose-600');

  const stats = [
    { label: 'Total P&L', value: `₹${inr(r.totalPnl)}`, cls: tone(profit) },
    { label: 'Return', value: `${r.returnPercent.toFixed(2)}%`, cls: tone(profit) },
    { label: 'Max drawdown', value: `${r.maxDrawdownPercent.toFixed(2)}%`, cls: 'text-rose-600' },
    { label: 'Trades', value: String(r.totalTrades), cls: 'text-slate-900' },
    { label: 'Win rate', value: `${r.winRatePercent.toFixed(1)}%`, cls: 'text-slate-900' },
    { label: 'Candles', value: r.candleCount.toLocaleString('en-IN'), cls: 'text-slate-900' },
  ];

  // Trade-by-trade capital curve
  const values = [r.initialCapital];
  r.trades.forEach((t) => values.push(values[values.length - 1] + t.pnl));
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const W = 600;
  const H = 120;
  const P = 8;
  const pts = values
    .map((v, i) => `${P + (i / (values.length - 1 || 1)) * (W - P * 2)},${H - P - ((v - min) / range) * (H - P * 2)}`)
    .join(' ');

  return (
    <div className="space-y-3 border-t border-slate-100 pt-4">
      <p className="text-sm text-slate-600">
        <span className="font-medium text-slate-900">{r.strategyName}</span> on {r.symbol}
      </p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs text-slate-500">{s.label}</p>
            <p className={`mt-0.5 text-base font-semibold ${s.cls}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {r.trades.length > 0 && (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-28 w-full rounded-lg bg-slate-50" role="img" aria-label="Capital curve">
          <polyline
            points={pts}
            fill="none"
            stroke={values[values.length - 1] >= values[0] ? '#059669' : '#e11d48'}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </svg>
      )}

      <div className="max-h-64 overflow-auto rounded-lg border border-slate-200">
        <table className="min-w-full divide-y divide-slate-100 text-xs">
          <thead className="sticky top-0 bg-slate-50 text-left font-medium text-slate-500">
            <tr>
              <th className="px-3 py-2">Entry</th>
              <th className="px-3 py-2 text-right">Price</th>
              <th className="px-3 py-2">Exit</th>
              <th className="px-3 py-2 text-right">Price</th>
              <th className="px-3 py-2 text-right">Qty</th>
              <th className="px-3 py-2 text-right">P&amp;L</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {r.trades.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                  No trades on this data.
                </td>
              </tr>
            )}
            {r.trades.map((t, i) => (
              <tr key={i}>
                <td className="px-3 py-1.5 text-slate-600">{formatDateTime(t.entryTimeUtc)}</td>
                <td className="px-3 py-1.5 text-right">{inr(t.entryPrice)}</td>
                <td className="px-3 py-1.5 text-slate-600">{formatDateTime(t.exitTimeUtc)}</td>
                <td className="px-3 py-1.5 text-right">{inr(t.exitPrice)}</td>
                <td className="px-3 py-1.5 text-right">{t.quantity}</td>
                <td className={`px-3 py-1.5 text-right font-medium ${tone(t.pnl >= 0)}`}>
                  {t.pnl >= 0 ? '+' : ''}
                  {inr(t.pnl)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
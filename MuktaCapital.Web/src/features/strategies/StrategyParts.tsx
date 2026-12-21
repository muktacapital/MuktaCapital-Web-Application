// src/components/strategy/StrategyParts.tsx
// Super Admin aur Trader ke pages ke shared hisse: StatusBadge, StrategyInfo, StrategyTestPanel
// Test result mein lightweight-charts (v5): candlestick + trade markers + equity curve,
// hover (computer) ya tap (mobile) par candle ki date aur OHLC dikhti hai.
// Dark mode: classes ke saath chart ke rang bhi theme ke hisaab se badalte hain.
//
// Install:  npm i lightweight-charts
import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, CheckCircle2, Loader2, Play } from 'lucide-react';
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  createChart,
  createSeriesMarkers,
  type IChartApi,
  type SeriesMarker,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import { STRATEGY_STATUS, type StrategyDetail } from '../admin/api/AdminStrategies';
import { parseCandlesCsv, type CandleInput, type StrategyTestRequest, type StrategyTestResult, type StrategyTestTrade } from '../admin/api/StrategyTest';


// ======================================================
// HELPERS
// ======================================================

const GOOD_TEXT = 'text-emerald-600 dark:text-emerald-400';
const BAD_TEXT = 'text-rose-600 dark:text-rose-400';

const STATUS_STYLE: Record<string, string> = {
  [STRATEGY_STATUS.Draft]:
    'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  [STRATEGY_STATUS.PendingApproval]:
    'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
  [STRATEGY_STATUS.Approved]:
    'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
  [STRATEGY_STATUS.Rejected]:
    'bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30',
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

/** <html> par "dark" class hai ya nahi, aur badalne par apne aap update (header ke toggle se) */
function useIsDark(): boolean {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    const root = document.documentElement;
    const update = () => setDark(root.classList.contains('dark'));
    update();

    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return dark;
}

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
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <div className="mt-0.5 text-sm text-slate-900 dark:text-slate-100">{children}</div>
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
        <Field label="Submitted">{formatDateTime(s.submittedAtIst)}</Field>
        <Field label="Reviewed">
          {s.reviewedAtIst ? `${s.reviewedByName ?? ''} · ${formatDateTime(s.reviewedAtIst)}` : '—'}
        </Field>
      </div>

      {s.description && (
        <Field label="Description">
          <p className="whitespace-pre-wrap">{s.description}</p>
        </Field>
      )}

      <div>
        <p className="mb-1 text-xs text-slate-500 dark:text-slate-400">Parameters</p>
        {params.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No parameters.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {params.map(([k, v]) => (
              <div key={k} className="rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                <p className="text-xs text-slate-500 dark:text-slate-400">{k}</p>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{String(v)}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {s.reviewComment && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
          <p className="text-xs text-slate-500 dark:text-slate-400">Last review comment</p>
          <p className="whitespace-pre-wrap">{s.reviewComment}</p>
        </div>
      )}

      <div
        className={`flex items-center gap-2 rounded-lg p-3 text-sm ${
          tested
            ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
            : 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
        }`}
      >
        {tested ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
        {tested
          ? `You tested version ${s.version} on ${formatDateTime(s.reviewerTestedAtIst)}.`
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
  // Chart ke liye: sirf "Paste candles" mode mein candles frontend ke paas hoti hain
  const [usedCandles, setUsedCandles] = useState<CandleInput[] | null>(null);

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
    setUsedCandles(null);
    try {
      const res = await runTest(strategyId, body);
      setResult(res);
      setUsedCandles(source === 'csv' ? (body.candles ?? null) : null);
      onTested?.();
    } catch {
      /* interceptor ne toast dikha diya */
    } finally {
      setRunning(false);
    }
  };

  const input =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/30';
  const label = 'mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400';

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
      <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Run a test</p>

      <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 text-sm dark:bg-slate-800 sm:w-72">
        {(['csv', 'saved'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setSource(s)}
            className={`rounded-md py-1.5 font-medium transition ${
              source === s
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100'
                : 'text-slate-500 dark:text-slate-400'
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

      {result && <TestResultView r={result} candles={usedCandles} />}
    </div>
  );
}

// ======================================================
// CHART HELPERS
// ======================================================

const UP = '#059669';
const DOWN = '#e11d48';

// Chart ke rang light aur dark ke liye (background modal ke rang se match karta hai)
const CHART_THEME = {
  light: { bg: '#ffffff', text: '#475569', grid: '#f1f5f9', border: '#e2e8f0', startLine: '#94a3b8' },
  dark: { bg: '#0f172a', text: '#94a3b8', grid: '#1e293b', border: '#334155', startLine: '#64748b' },
} as const;

// Chart time UTC seconds mein chalta hai. Bharat ke liye +5:30 jod diya, taaki axis aur tooltip IST dikhayein.
// UTC dikhana ho to 0 kar do.
const CHART_TZ_OFFSET_SECONDS = 19_800;

const toChartTime = (iso: string): number => Math.floor(new Date(iso).getTime() / 1000) + CHART_TZ_OFFSET_SECONDS;

const formatChartTime = (t: number): string =>
  new Date(t * 1000).toLocaleString('en-IN', {
    timeZone: 'UTC', // offset hum khud jod chuke hain
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

function makeChart(el: HTMLElement, dark: boolean): IChartApi {
  const c = dark ? CHART_THEME.dark : CHART_THEME.light;

  return createChart(el, {
    autoSize: true, // parent (modal) ki width ke saath apne aap badalta hai
    layout: {
      background: { type: ColorType.Solid, color: c.bg },
      textColor: c.text,
      fontSize: 11,
    },
    grid: { vertLines: { color: c.grid }, horzLines: { color: c.grid } },
    rightPriceScale: { borderColor: c.border },
    timeScale: { borderColor: c.border, timeVisible: true, secondsVisible: false },
    crosshair: { mode: CrosshairMode.Normal },
    // Mobile: seedha upar-neeche swipe se page scroll ho, chart nahi
    handleScroll: { vertTouchDrag: false },
    localization: { timeFormatter: (t: Time) => formatChartTime(Number(t)) },
  });
}

// ======================================================
// PRICE CHART (candlestick + volume + trade markers + hover/tap info)
// ======================================================

interface CandleRow {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface TradeEvent {
  kind: 'Buy' | 'Sell';
  trade: StrategyTestTrade;
  index: number;
}

interface HoverInfo extends CandleRow {
  changePct: number;
  events: TradeEvent[];
}

function buildHover(rows: CandleRow[], idx: number, events: Map<number, TradeEvent[]>): HoverInfo {
  const r = rows[idx];
  const prevClose = idx > 0 ? rows[idx - 1].close : r.open;
  return {
    ...r,
    changePct: prevClose ? ((r.close - prevClose) / prevClose) * 100 : 0,
    events: events.get(r.time) ?? [],
  };
}

function PriceChart({ candles, trades }: { candles: CandleInput[]; trades: StrategyTestTrade[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const dark = useIsDark();
  const [hover, setHover] = useState<HoverInfo | null>(null);
  // Mouse chart se bahar jaye to aakhri candle par wapas (container ke mouseleave se)
  const resetRef = useRef<(() => void) | null>(null);

  const prepared = useMemo(() => {
    // Same time ki duplicate candles hata do aur ascending sort karo (chart ki shart)
    const byTime = new Map<number, CandleRow>();
    for (const c of candles) {
      const time = toChartTime(c.timestampUtc);
      byTime.set(time, { time, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume });
    }
    const rows = [...byTime.values()].sort((a, b) => a.time - b.time);

    // Trade ka time kisi candle ke beech mein ho sakta hai: pichhli candle par rakho
    const snap = (t: number): number => {
      let lo = 0;
      let hi = rows.length - 1;
      let ans = 0;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (rows[mid].time <= t) {
          ans = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      return rows[ans]?.time ?? 0;
    };

    const events = new Map<number, TradeEvent[]>();
    const markers: SeriesMarker<Time>[] = [];
    const showText = trades.length <= 20;

    const addEvent = (time: number, ev: TradeEvent) => {
      const list = events.get(time);
      if (list) list.push(ev);
      else events.set(time, [ev]);
    };

    trades.forEach((trade, index) => {
      const entryTime = snap(toChartTime(trade.entryTimeUtc));
      const exitTime = snap(toChartTime(trade.exitTimeUtc));

      addEvent(entryTime, { kind: 'Buy', trade, index });
      addEvent(exitTime, { kind: 'Sell', trade, index });

      markers.push({
        time: entryTime as UTCTimestamp,
        position: 'belowBar',
        shape: 'arrowUp',
        color: UP,
        text: showText ? 'Buy' : '',
      });
      markers.push({
        time: exitTime as UTCTimestamp,
        position: 'aboveBar',
        shape: 'arrowDown',
        color: trade.pnl >= 0 ? UP : DOWN,
        text: showText ? 'Sell' : '',
      });
    });

    markers.sort((a, b) => Number(a.time) - Number(b.time));

    return { rows, events, markers };
  }, [candles, trades]);

  useEffect(() => {
    const el = ref.current;
    const { rows, events, markers } = prepared;
    if (!el || rows.length === 0) return;

    const chart = makeChart(el, dark);

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: UP,
      downColor: DOWN,
      wickUpColor: UP,
      wickDownColor: DOWN,
      borderVisible: false,
    });
    candleSeries.setData(
      rows.map((r) => ({ time: r.time as UTCTimestamp, open: r.open, high: r.high, low: r.low, close: r.close })),
    );
    candleSeries.priceScale().applyOptions({ scaleMargins: { top: 0.08, bottom: 0.25 } });

    // Volume neeche chhoti bars mein
    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
      lastValueVisible: false,
      priceLineVisible: false,
    });
    volumeSeries.priceScale().applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
    volumeSeries.setData(
      rows.map((r) => ({
        time: r.time as UTCTimestamp,
        value: r.volume,
        color: r.close >= r.open ? 'rgba(5,150,105,0.35)' : 'rgba(225,29,72,0.35)',
      })),
    );

    createSeriesMarkers(candleSeries, markers);
    chart.timeScale().fitContent();

    const indexByTime = new Map(rows.map((r, i) => [r.time, i] as const));
    const last = rows.length - 1;

    // Wahi candle dobara aaye to state mat badlo (bekaar re-render se chart hilta/blur hota hai)
    let current = -1;
    const show = (idx: number) => {
      if (idx === current) return;
      current = idx;
      setHover(buildHover(rows, idx, events));
    };

    show(last);
    resetRef.current = () => show(last);

    // Computer par mouse, mobile par tap/ungli: dono isi se aate hain.
    // Axis ya logo ke upar "candle nahi" milti hai: tab purani candle hi dikhne do (flicker nahi hoga).
    chart.subscribeCrosshairMove((param) => {
      if (param.time === undefined) return;
      const idx = indexByTime.get(Number(param.time));
      if (idx !== undefined) show(idx);
    });

    return () => {
      resetRef.current = null;
      chart.remove();
    };
    // dark badalne par chart naye rang ke saath dobara banta hai
  }, [prepared, dark]);

  const up = hover ? hover.close >= hover.open : true;
  const color = up ? GOOD_TEXT : BAD_TEXT;

  // Info bar ki height hamesha fixed (68px) aur har row ek line: content badalne par chart kabhi nahi hilta
  const rowClass =
    'flex h-6 items-center gap-x-4 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

  return (
    <div>
      <div className="mb-2 h-[68px] overflow-hidden rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/60">
        {hover && (
          <>
            <div className={rowClass}>
              <span className="shrink-0 font-medium text-slate-900 dark:text-slate-100">
                {formatChartTime(hover.time)}
              </span>
              <span className="shrink-0 text-slate-500 dark:text-slate-400">
                O <span className={color}>{inr(hover.open)}</span>
              </span>
              <span className="shrink-0 text-slate-500 dark:text-slate-400">
                H <span className={color}>{inr(hover.high)}</span>
              </span>
              <span className="shrink-0 text-slate-500 dark:text-slate-400">
                L <span className={color}>{inr(hover.low)}</span>
              </span>
              <span className="shrink-0 text-slate-500 dark:text-slate-400">
                C <span className={color}>{inr(hover.close)}</span>
              </span>
              <span className={`shrink-0 ${color}`}>
                {hover.changePct >= 0 ? '+' : ''}
                {hover.changePct.toFixed(2)}%
              </span>
              <span className="shrink-0 text-slate-500 dark:text-slate-400">
                Vol {hover.volume.toLocaleString('en-IN')}
              </span>
            </div>
            <div className={`mt-1 ${rowClass} gap-x-2`}>
              {hover.events.length === 0 ? (
                <span className="shrink-0 text-slate-400 dark:text-slate-500">No trade on this candle</span>
              ) : (
                hover.events.map((ev, i) => (
                  <span
                    key={i}
                    className={`shrink-0 rounded-md px-2 py-0.5 font-medium ${
                      ev.kind === 'Buy'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                    }`}
                  >
                    Trade #{ev.index + 1} · {ev.kind.toUpperCase()} {ev.trade.quantity} @{' '}
                    {inr(ev.kind === 'Buy' ? ev.trade.entryPrice : ev.trade.exitPrice)}
                    {ev.kind === 'Sell' && (
                      <>
                        {' '}
                        · P&amp;L {ev.trade.pnl >= 0 ? '+' : ''}
                        {inr(ev.trade.pnl)}
                      </>
                    )}
                  </span>
                ))
              )}
            </div>
          </>
        )}
      </div>
      <div
        ref={ref}
        onMouseLeave={() => resetRef.current?.()}
        className="h-[300px] w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
      />
    </div>
  );
}

// ======================================================
// EQUITY CHART (har trade ke baad capital)
// ======================================================

interface EquityPoint {
  time: number;
  value: number;
  label: string;
  pnl: number | null;
}

function EquityChart({ trades, initialCapital }: { trades: StrategyTestTrade[]; initialCapital: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const dark = useIsDark();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points = useMemo<EquityPoint[]>(() => {
    if (trades.length === 0) return [];

    const pts: EquityPoint[] = [];
    let capital = initialCapital;
    let lastTime = -Infinity;

    // Chart ko har point ka time alag aur badhta hua chahiye
    const push = (t: number, value: number, label: string, pnl: number | null) => {
      const time = Math.max(t, lastTime + 1);
      lastTime = time;
      pts.push({ time, value, label, pnl });
    };

    push(toChartTime(trades[0].entryTimeUtc), capital, 'Start', null);
    trades.forEach((tr, i) => {
      capital += tr.pnl;
      push(toChartTime(tr.exitTimeUtc), capital, `After trade #${i + 1}`, tr.pnl);
    });

    return pts;
  }, [trades, initialCapital]);

  useEffect(() => {
    const el = ref.current;
    if (!el || points.length === 0) return;

    const chart = makeChart(el, dark);
    const finalUp = points[points.length - 1].value >= initialCapital;

    const line = chart.addSeries(LineSeries, {
      color: finalUp ? UP : DOWN,
      lineWidth: 2,
      priceLineVisible: false,
    });
    line.setData(points.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
    line.createPriceLine({
      price: initialCapital,
      color: dark ? CHART_THEME.dark.startLine : CHART_THEME.light.startLine,
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      axisLabelVisible: false,
      title: 'Start',
    });
    chart.timeScale().fitContent();

    const indexByTime = new Map(points.map((p, i) => [p.time, i] as const));
    const last = points.length - 1;
    setHoverIdx(last);

    chart.subscribeCrosshairMove((param) => {
      const idx = param.time === undefined ? undefined : indexByTime.get(Number(param.time));
      if (idx !== undefined) setHoverIdx(idx); // axis/logo par purani value hi rahe
    });

    return () => chart.remove();
  }, [points, initialCapital, dark]);

  if (points.length === 0) return null;

  const p = hoverIdx !== null ? points[hoverIdx] : null;

  return (
    <div>
      <p className="mb-1 text-sm font-medium text-slate-800 dark:text-slate-200">Capital after each trade</p>
      <div className="mb-2 flex h-9 items-center gap-x-4 overflow-x-auto whitespace-nowrap rounded-lg bg-slate-50 px-3 text-xs dark:bg-slate-800/60 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {p && (
          <>
            <span className="shrink-0 font-medium text-slate-900 dark:text-slate-100">{p.label}</span>
            <span className="shrink-0 text-slate-500 dark:text-slate-400">{formatChartTime(p.time)}</span>
            <span className="shrink-0 text-slate-500 dark:text-slate-400">
              Capital{' '}
              <span className="font-medium text-slate-900 dark:text-slate-100">₹{inr(p.value)}</span>
            </span>
            {p.pnl !== null && (
              <span className={`shrink-0 ${p.pnl >= 0 ? GOOD_TEXT : BAD_TEXT}`}>
                P&amp;L {p.pnl >= 0 ? '+' : ''}
                {inr(p.pnl)}
              </span>
            )}
          </>
        )}
      </div>
      <div
        ref={ref}
        onMouseLeave={() => setHoverIdx(points.length - 1)}
        className="h-[170px] w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
      />
    </div>
  );
}

// ======================================================
// RESULT
// ======================================================

/**
 * Test ka poora result: stats, candlestick chart (agar candles hon), capital chart aur trades table.
 * className: bahar ke card ke hisaab se border/padding badalne ke liye ('' do to koi border nahi).
 */
export function TestResultView({
  r,
  candles,
  className = 'border-t border-slate-100 pt-4 dark:border-slate-800',
}: {
  r: StrategyTestResult;
  candles: CandleInput[] | null;
  className?: string;
}) {
  const profit = r.totalPnl >= 0;
  const tone = (good: boolean) => (good ? GOOD_TEXT : BAD_TEXT);
  const plain = 'text-slate-900 dark:text-slate-100';

  const stats = [
    { label: 'Total P&L', value: `₹${inr(r.totalPnl)}`, cls: tone(profit) },
    { label: 'Return', value: `${r.returnPercent.toFixed(2)}%`, cls: tone(profit) },
    { label: 'Max drawdown', value: `${r.maxDrawdownPercent.toFixed(2)}%`, cls: BAD_TEXT },
    { label: 'Trades', value: String(r.totalTrades), cls: plain },
    { label: 'Win rate', value: `${r.winRatePercent.toFixed(1)}%`, cls: plain },
    { label: 'Candles', value: r.candleCount.toLocaleString('en-IN'), cls: plain },
  ];

  return (
    <div className={`space-y-4 ${className}`}>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        <span className="font-medium text-slate-900 dark:text-slate-100">{r.strategyName}</span> on {r.symbol}
      </p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="text-xs text-slate-500 dark:text-slate-400">{s.label}</p>
            <p className={`mt-0.5 text-base font-semibold ${s.cls}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {candles && candles.length > 0 ? (
        <PriceChart candles={candles} trades={r.trades} />
      ) : (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
          The candle chart shows when you use “Paste candles”. With saved market data, only the capital chart is shown.
        </p>
      )}

      <EquityChart trades={r.trades} initialCapital={r.initialCapital} />

      <div className="max-h-64 overflow-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="min-w-full divide-y divide-slate-100 text-xs text-slate-800 dark:divide-slate-800 dark:text-slate-200">
          <thead className="sticky top-0 bg-slate-50 text-left font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <tr>
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Entry</th>
              <th className="px-3 py-2 text-right">Price</th>
              <th className="px-3 py-2">Exit</th>
              <th className="px-3 py-2 text-right">Price</th>
              <th className="px-3 py-2 text-right">Qty</th>
              <th className="px-3 py-2 text-right">P&amp;L</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {r.trades.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-slate-500 dark:text-slate-400">
                  No trades on this data.
                </td>
              </tr>
            )}
            {r.trades.map((t, i) => (
              <tr key={i}>
                <td className="px-3 py-1.5 text-slate-400 dark:text-slate-500">{i + 1}</td>
                <td className="px-3 py-1.5 text-slate-600 dark:text-slate-400">{formatDateTime(t.entryTimeUtc)}</td>
                <td className="px-3 py-1.5 text-right">{inr(t.entryPrice)}</td>
                <td className="px-3 py-1.5 text-slate-600 dark:text-slate-400">{formatDateTime(t.exitTimeUtc)}</td>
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
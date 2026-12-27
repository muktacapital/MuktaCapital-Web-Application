// src/pages/admin/StrategyTest.tsx
// Route: /admin/strategies/:id/test  (aur chaho to /admin/strategies/test bina id ke)
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { TestResultView } from '../../strategies/StrategyParts';
import { ArrowLeft, FlaskConical, Loader2, Play, } from 'lucide-react';
import { listStrategies, type StrategyListItem } from '../api/AdminStrategies';
import { parseCandlesCsv, testStrategy, type CandleInput, type StrategyTestRequest, type StrategyTestResult } from '../api/StrategyTest';
import { Button, Input, Select, Textarea } from '../../../design-system';

// NOTE: path apne project ke hisaab se badlo (jahan StrategyParts.tsx rakhi hai)

type DataSource = 'saved' | 'csv';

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
  // Chart ke liye: sirf "Paste candles" mode mein candles frontend ke paas hoti hain
  const [usedCandles, setUsedCandles] = useState<CandleInput[] | null>(null);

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
    setUsedCandles(null);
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
    setUsedCandles(null);
    try {
      const res = await testStrategy(selectedId, body);
      setResult(res);
      setUsedCandles(source === 'csv' ? (body.candles ?? null) : null);
    } catch {
      /* toast already */
    } finally {
      setRunning(false);
    }
  };

  // dark:[color-scheme:dark] se date picker ka calendar icon aur popup bhi dark ho jata hai
  const input =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:[color-scheme:dark] dark:focus:border-indigo-400 dark:focus:ring-indigo-500/30';
  const label = 'mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200';

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      <div>
        <Link
          to="/admin/strategies"
          className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
        >
          <ArrowLeft size={14} /> Back to strategies
        </Link>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
          <FlaskConical size={22} className="text-indigo-600 dark:text-indigo-400" /> Test strategy
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Run a strategy on past candles and check the trades, profit and drawdown before you send it for approval.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
        {/* ---------- Left: options ---------- */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
          <div>
            <label className={label}>Strategy</label>
            <Select id="ddlAdminStrategyTestTarget"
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
            </Select>
          </div>

          <div>
            <label className={label}>Candle data</label>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 text-sm dark:bg-slate-800">
              {(['saved', 'csv'] as const).map((s) => (
                <Button id={`btnAdminStrategyTestSource-${s}`}
                  key={s}
                  onClick={() => setSource(s)}
                  className={`rounded-md py-1.5 font-medium transition ${
                    source === s
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {s === 'saved' ? 'Saved market data' : 'Paste candles'}
                </Button>
              ))}
            </div>
            {source === 'saved' && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                The candle chart is shown only with “Paste candles”.
              </p>
            )}
          </div>

          <div>
            <label className={label}>Symbol</label>
            <Input id="txtAdminStrategyTestSymbol"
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
                <Input id="dtAdminStrategyTestFrom" type="date" className={input} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              </div>
              <div>
                <label className={label}>To</label>
                <Input id="dtAdminStrategyTestTo" type="date" className={input} value={toDate} onChange={(e) => setToDate(e.target.value)} />
              </div>
              <p className="col-span-2 -mt-1 text-xs text-slate-500 dark:text-slate-400">
                Leave dates empty to use all saved candles.
              </p>
            </div>
          ) : (
            <div>
              <label className={label}>Candles (CSV)</label>
              <Textarea id="txtAdminStrategyTestCandles"
                className={`${input} font-mono text-xs`}
                rows={8}
                value={csv}
                onChange={(e) => setCsv(e.target.value)}
                placeholder={'timestamp,open,high,low,close,volume\n2025-01-01T09:15:00Z,100,102,99,101,1500'}
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">One candle per line. Max 50,000 candles.</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div>
              <label className={label}>Initial capital</label>
              <Input id="numAdminStrategyTestCapital" className={input} type="number" value={initialCapital} onChange={(e) => setInitialCapital(e.target.value)} />
            </div>
            <div>
              <label className={label}>Quantity</label>
              <Input id="numAdminStrategyTestQuantity" className={input} type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </div>
            <div>
              <label className={label}>Commission per order</label>
              <Input id="numAdminStrategyTestCommission" className={input} type="number" value={commission} onChange={(e) => setCommission(e.target.value)} />
            </div>
            <div>
              <label className={label}>Slippage (bps)</label>
              <Input id="numAdminStrategyTestSlippage" className={input} type="number" value={slippage} onChange={(e) => setSlippage(e.target.value)} />
            </div>
          </div>

          <Button id="btnRunAdminStrategyTest"
            onClick={() => void run()}
            disabled={running}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            {running ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
            {running ? 'Running test…' : 'Run test'}
          </Button>
        </div>

        {/* ---------- Right: result ---------- */}
        <div className="min-w-0">
          {!result && !running && (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-400">
              <FlaskConical size={32} className="mb-3 text-slate-300 dark:text-slate-600" />
              <p className="font-medium text-slate-700 dark:text-slate-200">No results yet</p>
              <p className="text-sm">Choose a strategy and click “Run test”.</p>
            </div>
          )}
          {running && (
            <div className="flex h-full min-h-[300px] items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
              <Loader2 className="animate-spin text-indigo-600 dark:text-indigo-400" size={28} />
            </div>
          )}
          {result && !running && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
              {/* StrategyParts ka component: stats + candlestick chart + capital chart + trades */}
              <TestResultView r={result} candles={usedCandles} className="" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

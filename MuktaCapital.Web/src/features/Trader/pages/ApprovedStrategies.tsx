// src/pages/trader/ApprovedStrategies.tsx
// Route: /trader/strategies
// Super Admin ki approve ki hui (aur Admin ki active ki hui) strategies: dekho aur test karo.
import { useEffect, useMemo, useState } from 'react';
import { BadgeCheck, FlaskConical, Loader2, RefreshCw, Search, X } from 'lucide-react';
import { getApprovedStrategy, listApprovedStrategies, testApprovedStrategy, type TraderStrategy } from '../api/TraderStrategies';
import { formatDateTime, StrategyTestPanel } from '../../strategies/StrategyParts';


// NOTE: API errors ka toast axios interceptor already dikhata hai.

export default function ApprovedStrategies() {
  const [items, setItems] = useState<TraderStrategy[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await listApprovedStrategies());
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  // List chhoti hoti hai (paging nahi), isliye search yahin browser mein
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (s) =>
        s.name.toLowerCase().includes(term) ||
        s.strategyType.toLowerCase().includes(term) ||
        (s.defaultSymbol ?? '').toLowerCase().includes(term),
    );
  }, [items, search]);

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900">
          <BadgeCheck size={22} className="text-indigo-600" /> Approved strategies
        </h1>
        <p className="text-sm text-slate-500">
          These strategies are approved by the Super Admin and live. Test any of them on past candles.
        </p>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, type or symbol"
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>
        <button
          onClick={() => void load()}
          title="Refresh"
          className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {loading && items.length === 0 ? (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-indigo-600" size={24} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
          {items.length === 0
            ? 'No approved strategies are live right now.'
            : 'No strategies match your search.'}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <div key={s.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-slate-900">{s.name}</h3>
                <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  Live
                </span>
              </div>
              <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-slate-500">
                {s.description || 'No description.'}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-slate-600">
                <span className="rounded-md bg-slate-100 px-2 py-0.5">{s.strategyType}</span>
                {s.defaultSymbol && <span className="rounded-md bg-slate-100 px-2 py-0.5">{s.defaultSymbol}</span>}
                {s.timeFrame && <span className="rounded-md bg-slate-100 px-2 py-0.5">{s.timeFrame}</span>}
              </div>

              <div className="mt-4 flex items-center justify-between pt-1">
                <span className="text-xs text-slate-400">Approved {formatDateTime(s.approvedAtUtc)}</span>
                <button
                  onClick={() => setOpenId(s.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  <FlaskConical size={14} /> View and test
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {openId && <DetailModal id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}

// ======================================================
// DETAIL + TEST MODAL
// ======================================================

function DetailModal({ id, onClose }: { id: string; onClose: () => void }) {
  const [s, setS] = useState<TraderStrategy | null>(null);

  useEffect(() => {
    getApprovedStrategy(id)
      .then(setS)
      .catch(onClose);
  }, [id, onClose]);

  const params = Object.entries(s?.parameters ?? {});

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4">
      <div className="my-8 w-full max-w-3xl rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-900">{s ? s.name : 'Loading…'}</h2>
          <button onClick={onClose} className="rounded-md p-1 text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>

        {!s ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-indigo-600" size={24} />
          </div>
        ) : (
          <div className="space-y-5 px-5 py-4">
            <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
              <Info label="Type" value={s.strategyType} />
              <Info label="Symbol" value={s.defaultSymbol ?? '—'} />
              <Info label="Time frame" value={s.timeFrame ?? '—'} />
            </div>

            {s.description && <p className="whitespace-pre-wrap text-sm text-slate-700">{s.description}</p>}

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

            <StrategyTestPanel strategyId={s.id} defaultSymbol={s.defaultSymbol} runTest={testApprovedStrategy} />
          </div>
        )}
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-0.5 text-slate-900">{value}</p>
    </div>
  );
}
// src/pages/trader/MyStrategies.tsx
// Route: /trader/my-strategies
// Trader ki apni strategies: banao, badlo, hatao, active karo aur test karo. Approval nahi lagta.
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FlaskConical,
  Loader2,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import type { StrategyParameters, StrategyTypeDto } from '../../admin/api/AdminStrategies';
import { createMyStrategy, deleteMyStrategy, getMyStrategyTypes, listMyStrategies, setMyStrategyActive, testMyOwnStrategy, updateMyStrategy, type MyStrategy } from '../api/TraderMyStrategies';
import { formatDateTime, StrategyTestPanel } from '../../strategies/StrategyParts';
import { Button, SearchInput } from '../../../design-system';


// NOTE: API errors ka toast axios interceptor already dikhata hai.

const TIME_FRAMES = ['1m', '5m', '15m', '30m', '1h', '4h', '1d'];

// Dark mode ke liye shared classes (input, button, modal)
const INPUT_CLASS =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/30';
const OVERLAY_CLASS =
  'fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 dark:bg-black/60';
const MODAL_CLASS = 'my-8 w-full rounded-2xl bg-white shadow-xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800';
const MODAL_HEADER_CLASS =
  'flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800';
const MODAL_FOOTER_CLASS =
  'flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800';
const CLOSE_BTN_CLASS =
  'rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800';

// ======================================================
// FORM STATE
// ======================================================

interface FormState {
  name: string;
  description: string;
  strategyType: string;
  defaultSymbol: string;
  timeFrame: string;
  params: Record<string, string>;
}

const emptyForm: FormState = {
  name: '',
  description: '',
  strategyType: '',
  defaultSymbol: '',
  timeFrame: '',
  params: {},
};

const toStringMap = (obj: StrategyParameters): Record<string, string> =>
  Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, String(v)]));

// Form ke string values ko wapas sahi type (number / boolean / string) mein badalna
const buildParameters = (
  params: Record<string, string>,
  reference: StrategyParameters,
): StrategyParameters | null => {
  const out: StrategyParameters = {};
  for (const [key, raw] of Object.entries(params)) {
    const sample = reference[key];
    if (typeof sample === 'number') {
      const n = Number(raw);
      if (raw.trim() === '' || Number.isNaN(n)) {
        toast.error(`"${key}" must be a number.`, { id: `param-${key}` });
        return null;
      }
      out[key] = n;
    } else if (typeof sample === 'boolean') {
      out[key] = raw === 'true';
    } else {
      out[key] = raw;
    }
  }
  return out;
};

// ======================================================
// PAGE
// ======================================================

export default function MyStrategies() {
  const [types, setTypes] = useState<StrategyTypeDto[]>([]);
  const [items, setItems] = useState<MyStrategy[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MyStrategy | null>(null);
  const [testing, setTesting] = useState<MyStrategy | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await listMyStrategies());
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    getMyStrategyTypes()
      .then(setTypes)
      .catch(() => undefined);
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (s) => s.name.toLowerCase().includes(term) || s.strategyType.toLowerCase().includes(term),
    );
  }, [items, search]);

  const runAction = async (id: string, fn: () => Promise<unknown>, successMsg: string) => {
    setBusyId(id);
    try {
      await fn();
      toast.success(successMsg);
      await load();
    } catch {
      /* toast already */
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = (s: MyStrategy) => {
    if (!window.confirm(`Delete "${s.name}"? This cannot be undone.`)) return;
    void runAction(s.id, () => deleteMyStrategy(s.id), 'Strategy deleted.');
  };

  const iconBtn =
    'rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100';

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            <UserCog size={22} className="text-indigo-600 dark:text-indigo-400" /> My strategies
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Your own strategies. Only you can see them, and they need no approval.
          </p>
        </div>
        <Button id="btnCreateMyStrategy"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus size={16} /> New strategy
        </Button>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
          />
          <SearchInput id="txtMyStrategySearch" value={search} onChange={setSearch} placeholder="Search by name or type" />
        </div>
        <Button id="btnRefreshMyStrategies" variant="outline"
          onClick={() => void load()}
          title="Refresh"
          className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Symbol</th>
                <th className="px-4 py-3">Time frame</th>
                <th className="px-4 py-3">Live</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading && items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400 dark:text-slate-500">
                    <Loader2 className="mx-auto animate-spin" size={20} />
                  </td>
                </tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500 dark:text-slate-400">
                    {items.length === 0
                      ? 'You have no strategies yet. Click “New strategy” to create one.'
                      : 'No strategies match your search.'}
                  </td>
                </tr>
              )}
              {filtered.map((s) => {
                const busy = busyId === s.id;
                return (
                  <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{s.name}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{s.strategyType}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{s.defaultSymbol ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{s.timeFrame ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          s.isActive
                            ? 'font-medium text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }
                      >
                        {s.isActive ? 'Active' : 'Off'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {formatDateTime(s.updatedAtIst ?? s.createdAtIst)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-0.5">
                        {busy && <Loader2 size={16} className="mr-1 animate-spin text-slate-400 dark:text-slate-500" />}
                        <button className={iconBtn} title="Test strategy" disabled={busy} onClick={() => setTesting(s)}>
                          <FlaskConical size={16} />
                        </button>
                        <button
                          className={iconBtn}
                          title="Edit"
                          disabled={busy}
                          onClick={() => {
                            setEditing(s);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className={iconBtn}
                          title={s.isActive ? 'Deactivate' : 'Activate'}
                          disabled={busy}
                          onClick={() =>
                            void runAction(
                              s.id,
                              () => setMyStrategyActive(s.id, !s.isActive),
                              s.isActive ? 'Strategy deactivated.' : 'Strategy activated.',
                            )
                          }
                        >
                          <Power size={16} className={s.isActive ? 'text-emerald-600 dark:text-emerald-400' : ''} />
                        </button>
                        <button
                          className={iconBtn}
                          title={s.isActive ? 'Deactivate before deleting' : 'Delete'}
                          disabled={busy || s.isActive}
                          onClick={() => handleDelete(s)}
                        >
                          <Trash2 size={16} className="text-rose-600 dark:text-rose-400" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-200 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
          {items.length} {items.length === 1 ? 'strategy' : 'strategies'}
        </div>
      </div>

      {formOpen && (
        <FormModal
          types={types}
          editing={editing}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            void load();
          }}
        />
      )}

      {testing && <TestModal s={testing} onClose={() => setTesting(null)} />}
    </div>
  );
}

// ======================================================
// TEST MODAL
// ======================================================

function TestModal({ s, onClose }: { s: MyStrategy; onClose: () => void }) {
  return (
    <div className={OVERLAY_CLASS}>
      <div className={`${MODAL_CLASS} max-w-3xl`}>
        <div className={MODAL_HEADER_CLASS}>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Test: {s.name}</h2>
          <button onClick={onClose} className={CLOSE_BTN_CLASS}>
            <X size={18} />
          </button>
        </div>
        <div className="px-5 py-4">
          <StrategyTestPanel strategyId={s.id} defaultSymbol={s.defaultSymbol} runTest={testMyOwnStrategy} />
        </div>
      </div>
    </div>
  );
}

// ======================================================
// CREATE / EDIT MODAL
// ======================================================

interface FormModalProps {
  types: StrategyTypeDto[];
  editing: MyStrategy | null;
  onClose: () => void;
  onSaved: () => void;
}

function FormModal({ types, editing, onClose, onSaved }: FormModalProps) {
  const [form, setForm] = useState<FormState>(() =>
    editing
      ? {
          name: editing.name,
          description: editing.description ?? '',
          strategyType: editing.strategyType,
          defaultSymbol: editing.defaultSymbol ?? '',
          timeFrame: editing.timeFrame ?? '',
          params: toStringMap(editing.parameters),
        }
      : emptyForm,
  );
  const [saving, setSaving] = useState(false);

  const selectedType = useMemo(
    () => types.find((t) => t.code === form.strategyType),
    [types, form.strategyType],
  );

  // Kaun sa param number hai / boolean hai: default ya saved parameters se pata chalta hai
  const reference = useMemo<StrategyParameters>(
    () => ({ ...(editing?.parameters ?? {}), ...(selectedType?.defaultParameters ?? {}) }),
    [editing, selectedType],
  );

  // Naya strategy: pehla type auto-select
  useEffect(() => {
    if (!editing && !form.strategyType && types.length > 0) {
      const first = types[0];
      setForm((f) => ({ ...f, strategyType: first.code, params: toStringMap(first.defaultParameters) }));
    }
  }, [types, editing, form.strategyType]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const onTypeChange = (code: string) => {
    const t = types.find((x) => x.code === code);
    setForm((f) => ({ ...f, strategyType: code, params: toStringMap(t?.defaultParameters ?? {}) }));
  };

  const save = async () => {
    const name = form.name.trim();
    if (name.length < 2 || name.length > 200) {
      toast.error('Name must be 2 to 200 characters.', { id: 'f-name' });
      return;
    }
    if (!form.strategyType) {
      toast.error('Please choose a strategy type.', { id: 'f-type' });
      return;
    }
    const parameters = buildParameters(form.params, reference);
    if (!parameters) return;

    const body = {
      name,
      description: form.description.trim() || null,
      strategyType: form.strategyType,
      parameters,
      defaultSymbol: form.defaultSymbol.trim() || null,
      timeFrame: form.timeFrame.trim() || null,
    };

    setSaving(true);
    try {
      if (editing) await updateMyStrategy(editing.id, body);
      else await createMyStrategy(body);
      toast.success(editing ? 'Strategy updated.' : 'Strategy created.');
      onSaved();
    } catch {
      /* toast already */
    } finally {
      setSaving(false);
    }
  };

  const label = 'mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300';
  const paramKeys = Object.keys(form.params);

  return (
    <div className={OVERLAY_CLASS}>
      <div className={`${MODAL_CLASS} max-w-2xl`}>
        <div className={MODAL_HEADER_CLASS}>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {editing ? 'Edit strategy' : 'New strategy'}
          </h2>
          <button onClick={onClose} className={CLOSE_BTN_CLASS}>
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div>
            <label className={label}>Name</label>
            <input
              className={INPUT_CLASS}
              value={form.name}
              maxLength={200}
              onChange={(e) => set('name', e.target.value)}
              placeholder="e.g. My EMA 9/21"
            />
          </div>

          <div>
            <label className={label}>Description</label>
            <textarea
              className={INPUT_CLASS}
              rows={2}
              maxLength={1000}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="What does this strategy do?"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label className={label}>Strategy type</label>
              <select
                className={INPUT_CLASS}
                value={form.strategyType}
                onChange={(e) => onTypeChange(e.target.value)}
              >
                {types.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.displayName}
                  </option>
                ))}
              </select>
              {selectedType?.description && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{selectedType.description}</p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className={label}>Default symbol</label>
              <input
                className={INPUT_CLASS}
                maxLength={50}
                value={form.defaultSymbol}
                onChange={(e) => set('defaultSymbol', e.target.value)}
                placeholder="e.g. NIFTY"
              />
            </div>
            <div>
              <label className={label}>Time frame</label>
              <input
                className={INPUT_CLASS}
                list="my-tf-options"
                maxLength={20}
                value={form.timeFrame}
                onChange={(e) => set('timeFrame', e.target.value)}
                placeholder="5m"
              />
              <datalist id="my-tf-options">
                {TIME_FRAMES.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
          </div>

          {paramKeys.length > 0 && (
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <p className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">Parameters</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {paramKeys.map((key) => {
                  const isBool = typeof reference[key] === 'boolean';
                  const isNum = typeof reference[key] === 'number';
                  return (
                    <div key={key}>
                      <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                        {key}
                      </label>
                      {isBool ? (
                        <select
                          className={INPUT_CLASS}
                          value={form.params[key]}
                          onChange={(e) => set('params', { ...form.params, [key]: e.target.value })}
                        >
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      ) : (
                        <input
                          className={INPUT_CLASS}
                          type={isNum ? 'number' : 'text'}
                          step="any"
                          value={form.params[key]}
                          onChange={(e) => set('params', { ...form.params, [key]: e.target.value })}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className={MODAL_FOOTER_CLASS}>
          <button
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={() => void save()}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {editing ? 'Save changes' : 'Create strategy'}
          </button>
        </div>
      </div>
    </div>
  );
}

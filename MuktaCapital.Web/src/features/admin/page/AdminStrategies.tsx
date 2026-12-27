// src/pages/admin/AdminStrategies.tsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Loader2,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { createStrategy, deleteStrategy, getStrategy, getStrategyTypes, listStrategies, setStrategyActive, STATUS_FILTER_OPTIONS, STRATEGY_STATUS, submitStrategy, updateStrategy, withdrawStrategy, type SaveStrategyRequest, type StrategyDetail, type StrategyListItem, type StrategyParameters, type StrategyTypeDto } from '../api/AdminStrategies';
import { Button, Input, SearchInput, Select, Textarea } from '../../../design-system';


// NOTE: API errors ka toast axios interceptor already dikhata hai,
// isliye yahan catch mein sirf loading band karte hain.

const PAGE_SIZE = 10;
const TIME_FRAMES = ['1m', '5m', '15m', '30m', '1h', '4h', '1d'];
const SELECT_CLASS =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/30';
const STATUS_STYLE: Record<string, string> = {
  [STRATEGY_STATUS.Draft]:
    'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600',
  [STRATEGY_STATUS.PendingApproval]:
    'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/30',
  [STRATEGY_STATUS.Approved]:
    'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30',
  [STRATEGY_STATUS.Rejected]:
    'bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/30',
};

const STATUS_LABEL: Record<string, string> = {
  [STRATEGY_STATUS.PendingApproval]: 'Pending approval',
};

const statusLabel = (s: string) => STATUS_LABEL[s] ?? s;

const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';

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
// SHARED DARK-MODE-AWARE CLASS STRINGS
// ======================================================


// ======================================================
// PAGE
// ======================================================

export default function AdminStrategies() {
  const navigate = useNavigate();

  const [types, setTypes] = useState<StrategyTypeDto[]>([]);
  const [items, setItems] = useState<StrategyListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [activeFilter, setActiveFilter] = useState<'' | 'true' | 'false'>('');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StrategyDetail | null>(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  // Search debounce
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    getStrategyTypes()
      .then(setTypes)
      .catch(() => undefined);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listStrategies({
        search,
        status,
        isActive: activeFilter === '' ? undefined : activeFilter === 'true',
        page,
        pageSize: PAGE_SIZE,
      });
      setItems(res.items);
      setTotalCount(res.totalCount);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [search, status, activeFilter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  // ---------- actions ----------

  const runAction = async (id: string, fn: () => Promise<unknown>, successMsg: string) => {
    setBusyId(id);
    try {
      await fn();
      toast.success(successMsg);
      await load();
    } catch {
      /* interceptor ne toast dikha diya */
    } finally {
      setBusyId(null);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = async (id: string) => {
    setBusyId(id);
    try {
      setEditing(await getStrategy(id));
      setModalOpen(true);
    } catch {
      /* toast already */
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = (s: StrategyListItem) => {
    if (!window.confirm(`Delete "${s.name}"? This cannot be undone.`)) return;
    void runAction(s.id, () => deleteStrategy(s.id), 'Strategy deleted.');
  };

  const handleSubmit = (s: StrategyListItem) => {
    if (!window.confirm(`Send "${s.name}" to Super Admin for approval?`)) return;
    void runAction(s.id, () => submitStrategy(s.id), 'Sent for approval.');
  };

  // ---------- render ----------

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Strategies</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Create a strategy, test it, then send it to the Super Admin for approval.
          </p>
        </div>
        <Button id="btnCreateAdminStrategy"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:focus-visible:ring-offset-slate-900"
        >
          <Plus size={16} /> New strategy
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <SearchInput id="txtAdminStrategySearch" value={searchInput} onChange={setSearchInput} placeholder="Search by name" />
        </div>
        <Select id="ddlAdminStrategyStatus"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className={`${SELECT_CLASS} !w-auto min-w-[150px] flex-1 sm:flex-none`}
        >
          <option value="">All statuses</option>
          {STATUS_FILTER_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </Select>
        <Select id="ddlAdminStrategyActiveFilter"
          value={activeFilter}
          onChange={(e) => {
            setActiveFilter(e.target.value as '' | 'true' | 'false');
            setPage(1);
          }}
         className={`${SELECT_CLASS} !w-auto min-w-[150px] flex-1 sm:flex-none`}
        >
          <option value="">Active and inactive</option>
          <option value="true">Active only</option>
          <option value="false">Inactive only</option>
        </Select>
        <Button id="btnRefreshAdminStrategies" variant="outline"
          onClick={() => void load()}
          title="Refresh"
          className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </Button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-700">
            <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Symbol</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Live</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading && items.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-400 dark:text-slate-500">
                    <Loader2 className="mx-auto animate-spin" size={20} />
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-500 dark:text-slate-400">
                    No strategies found. Click “New strategy” to create your first one.
                  </td>
                </tr>
              )}
              {items.map((s) => (
                <StrategyRow
                  key={s.id}
                  s={s}
                  busy={busyId === s.id}
                  onEdit={() => void openEdit(s.id)}
                  onDelete={() => handleDelete(s)}
                  onSubmit={() => handleSubmit(s)}
                  onWithdraw={() =>
                    void runAction(s.id, () => withdrawStrategy(s.id), 'Moved back to draft.')
                  }
                  onToggleActive={() =>
                    void runAction(
                      s.id,
                      () => setStrategyActive(s.id, !s.isActive),
                      s.isActive ? 'Strategy deactivated.' : 'Strategy activated.',
                    )
                  }
                  onTest={() => navigate(`/admin/strategies/${s.id}/test`)}
                />
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
          <span>
            {totalCount} {totalCount === 1 ? 'strategy' : 'strategies'}
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:hover:bg-slate-800"
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:hover:bg-slate-800"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <StrategyFormModal
          types={types}
          editing={editing}
          onClose={() => setModalOpen(false)}
          onSaved={() => {
            setModalOpen(false);
            void load();
          }}
        />
      )}
    </div>
  );
}

// ======================================================
// ROW
// ======================================================

interface RowProps {
  s: StrategyListItem;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onSubmit: () => void;
  onWithdraw: () => void;
  onToggleActive: () => void;
  onTest: () => void;
}

function StrategyRow({ s, busy, onEdit, onDelete, onSubmit, onWithdraw, onToggleActive, onTest }: RowProps) {
  const pending = s.status === STRATEGY_STATUS.PendingApproval;
  const canSubmit = s.status === STRATEGY_STATUS.Draft || s.status === STRATEGY_STATUS.Rejected;
  const canToggle = s.status === STRATEGY_STATUS.Approved;

  const iconBtn =
    'rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100';

  return (
    <tr className="hover:bg-slate-50/60 dark:hover:bg-slate-800/50">
      <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{s.name}</td>
      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.strategyType}</td>
      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.defaultSymbol ?? '—'}</td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
            STATUS_STYLE[s.status] ?? STATUS_STYLE[STRATEGY_STATUS.Draft]
          }`}
        >
          {statusLabel(s.status)}
        </span>
      </td>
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
      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">v{s.version}</td>
      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
        {formatDate(s.updatedAtIst ?? s.createdAtIst)}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-0.5">
          {busy && <Loader2 size={16} className="mr-1 animate-spin text-slate-400 dark:text-slate-500" />}
          <button className={iconBtn} title="Test strategy" disabled={busy} onClick={onTest}>
            <FlaskConical size={16} />
          </button>
          <button id="btnCloseAdminStrategyDialog"
            className={iconBtn}
            title={pending ? 'Withdraw it first to edit' : 'Edit'}
            disabled={busy || pending}
            onClick={onEdit}
          >
            <Pencil size={16} />
          </button>
          {canSubmit && (
            <button className={iconBtn} title="Send for approval" disabled={busy} onClick={onSubmit}>
              <Send size={16} className="text-indigo-600 dark:text-indigo-400" />
            </button>
          )}
          {pending && (
            <button className={iconBtn} title="Withdraw from approval" disabled={busy} onClick={onWithdraw}>
              <Undo2 size={16} className="text-amber-600 dark:text-amber-400" />
            </button>
          )}
          <button
            className={iconBtn}
            title={
              canToggle
                ? s.isActive
                  ? 'Deactivate'
                  : 'Activate'
                : 'Only approved strategies can be activated'
            }
            disabled={busy || !canToggle}
            onClick={onToggleActive}
          >
            <Power size={16} className={s.isActive ? 'text-emerald-600 dark:text-emerald-400' : ''} />
          </button>
          <button
            className={iconBtn}
            title={s.isActive ? 'Deactivate before deleting' : pending ? 'Withdraw it first' : 'Delete'}
            disabled={busy || s.isActive || pending}
            onClick={onDelete}
          >
            <Trash2 size={16} className="text-rose-600 dark:text-rose-400" />
          </button>
        </div>
      </td>
    </tr>
  );
}

// ======================================================
// CREATE / EDIT MODAL
// ======================================================

interface ModalProps {
  types: StrategyTypeDto[];
  editing: StrategyDetail | null;
  onClose: () => void;
  onSaved: () => void;
}

function StrategyFormModal({ types, editing, onClose, onSaved }: ModalProps) {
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
  const [submitAfter, setSubmitAfter] = useState(false);

  const selectedType = useMemo(
    () => types.find((t) => t.code === form.strategyType),
    [types, form.strategyType],
  );

  // Kaun sa param number hai / boolean hai: default parameters ya saved parameters se pata chalta hai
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

  const save = async (andSubmit: boolean) => {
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

    const body: SaveStrategyRequest = {
      name,
      description: form.description.trim() || null,
      strategyType: form.strategyType,
      parameters,
      defaultSymbol: form.defaultSymbol.trim() || null,
      timeFrame: form.timeFrame.trim() || null,
    };

    setSaving(true);
    setSubmitAfter(andSubmit);
    try {
      const saved = editing ? await updateStrategy(editing.id, body) : await createStrategy(body);
      if (andSubmit) {
        await submitStrategy(saved.id);
        toast.success('Saved and sent for approval.');
      } else {
        toast.success(editing ? 'Strategy updated.' : 'Saved as draft.');
      }
      onSaved();
    } catch {
      /* toast already */
    } finally {
      setSaving(false);
    }
  };

  const input =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/30';
  const label = 'mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200';

  const paramKeys = Object.keys(form.params);
  const logicWarning =
    editing?.status === STRATEGY_STATUS.Approved
      ? 'This strategy is approved. If you change the type, parameters, symbol or time frame, it goes back to Draft, is switched off, and needs approval again.'
      : null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 dark:bg-black/70">
      <div className="my-8 w-full max-w-2xl rounded-2xl bg-white shadow-xl dark:border dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-700">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {editing ? `Edit strategy (v${editing.version})` : 'New strategy'}
          </h2>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          {editing?.status === STRATEGY_STATUS.Rejected && (
            <div className="flex gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-400/30 dark:bg-rose-500/10 dark:text-rose-300">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">Rejected by {editing.reviewedByName ?? 'Super Admin'}</p>
                <p>{editing.reviewComment || 'No comment was given.'}</p>
              </div>
            </div>
          )}
          {logicWarning && (
            <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-300">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <p>{logicWarning}</p>
            </div>
          )}

          <div>
            <label className={label}>Name</label>
            <Input id="txtAdminStrategyName"
              className={input}
              value={form.name}
              maxLength={200}
              onChange={(e) => set('name', e.target.value)}
              placeholder="e.g. EMA crossover 9/21"
            />
          </div>

          <div>
            <label className={label}>Description</label>
            <Textarea id="txtAdminStrategyDescription"
              className={input}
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
              <Select id="ddlAdminStrategyType"
                className={input}
                value={form.strategyType}
                onChange={(e) => onTypeChange(e.target.value)}
              >
                {types.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.displayName}
                  </option>
                ))}
              </Select>
              {selectedType?.description && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{selectedType.description}</p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className={label}>Default symbol</label>
              <Input id="txtAdminStrategySymbol"
                className={input}
                maxLength={50}
                value={form.defaultSymbol}
                onChange={(e) => set('defaultSymbol', e.target.value)}
                placeholder="e.g. NIFTY"
              />
            </div>
            <div>
              <label className={label}>Time frame</label>
              <Input id="txtAdminStrategyTimeFrame"
                className={input}
                list="tf-options"
                maxLength={20}
                value={form.timeFrame}
                onChange={(e) => set('timeFrame', e.target.value)}
                placeholder="5m"
              />
              <datalist id="tf-options">
                {TIME_FRAMES.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
          </div>

          {paramKeys.length > 0 && (
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <p className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-200">Parameters</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {paramKeys.map((key) => {
                  const isBool = typeof reference[key] === 'boolean';
                  const isNum = typeof reference[key] === 'number';
                  return (
                    <div key={key}>
                      <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                        {key}
                      </label>
                      {isBool ? (
                        <Select id={`ddlAdminStrategyParameter-${key}`}
                          className={input}
                          value={form.params[key]}
                          onChange={(e) => set('params', { ...form.params, [key]: e.target.value })}
                        >
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </Select>
                      ) : (
                        <Input id={`txtAdminStrategyParameter-${key}`}
                          className={input}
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

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-700">
          <Button id="btnCancelAdminStrategy" variant="outline"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </Button>
          <Button id="btnSaveAdminStrategyDraft" variant="outline"
            onClick={() => void save(false)}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg border border-indigo-600 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50 dark:border-indigo-400 dark:text-indigo-300 dark:hover:bg-indigo-500/10"
          >
            {saving && !submitAfter && <Loader2 size={14} className="animate-spin" />}
            {editing ? 'Save changes' : 'Save as draft'}
          </Button>
          <Button id="btnSaveAndSubmitAdminStrategy"
            onClick={() => void save(true)}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            {saving && submitAfter ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            Save and send for approval
          </Button>
        </div>
      </div>
    </div>
  );
}

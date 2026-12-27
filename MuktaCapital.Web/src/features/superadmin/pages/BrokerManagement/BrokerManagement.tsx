
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Building2, ChevronLeft, ChevronRight, Image as ImageIcon, Landmark,
  Loader2, Pencil, Plus, Power,RefreshCw, Search, Trash2, Upload, X,
} from 'lucide-react';
import { BROKER_LIMITS, BROKER_STATUS, BROKER_STATUS_OPTIONS, PAPER_BROKER_CODE,
  createBroker, deleteBroker, getBroker,listBrokerBusinessAccess, listBrokers, removeBrokerLogo,
  resolveLogoUrl, setBrokerActive, setBrokerBusinessAccess, updateBroker, uploadBrokerLogo,
  type BrokerBusinessAccess,type BrokerCredentialField,type BrokerDetail,
  type BrokerListItem,type BrokerStatus,type SaveBrokerRequest
} from '../../api/SuperAdminBrokers';
import { Button, Input, SearchInput, Select, Textarea } from '../../../../design-system';

// NOTE: API errors ka toast axios interceptor already dikhata hai,
// isliye catch mein sirf loading band karte hain. Yahan se sirf success aur form-validation ke toast aate hain.

const PAGE_SIZE = 10;

// ======================================================
// SHARED CLASSES (dark mode ke saath)
// ======================================================

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/30';
const SELECT_CLASS =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/30';
const LABEL_CLASS = 'mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300';
const ICON_BTN_CLASS =
  'rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100';
const OUTLINE_BTN_CLASS =
  'rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800';
const PRIMARY_BTN_CLASS =
  'inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50';
const PAGER_BTN_CLASS =
  'rounded-lg border border-slate-300 p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800';
const MODAL_OVERLAY_CLASS =
  'fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 dark:bg-black/60';
const MODAL_CLASS = 'my-8 w-full rounded-2xl bg-white shadow-xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800';
const MODAL_HEADER_CLASS =
  'flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800';
const MODAL_FOOTER_CLASS =
  'flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800';
const CLOSE_BTN_CLASS =
  'rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800';

const STATUS_STYLE: Record<BrokerStatus, { label: string; badge: string }> = {
  Active: {
    label: 'Active',
    badge:
      'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
  },
  Maintenance: {
    label: 'Maintenance',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
  },
  ComingSoon: {
    label: 'Coming soon',
    badge: 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30',
  },
};

const statusInfo = (s: string) => STATUS_STYLE[s as BrokerStatus] ?? STATUS_STYLE.Active;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

// ======================================================
// SMALL COMPONENTS
// ======================================================

function BrokerLogo({ url, name, size = 'size-9' }: { url: string | null; name: string; size?: string }) {
  const [failed, setFailed] = useState(false);
  const src = resolveLogoUrl(url);

  useEffect(() => setFailed(false), [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        onError={() => setFailed(true)}
        className={`${size} shrink-0 rounded-lg bg-white object-contain p-0.5 ring-1 ring-slate-200 dark:ring-slate-700`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${size} flex shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-sm font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300`}
    >
      {name.charAt(0).toUpperCase() || '?'}
    </span>
  );
}

function Switch({ checked, onChange, label, disabled, id}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
  id?: string | null;
}) {
  return (
    <label className={`flex items-center justify-between gap-3 ${disabled ? 'opacity-60' : 'cursor-pointer'}`} id="lblBrokerManagement106">
      <span className="text-sm text-slate-700 dark:text-slate-300">{label}</span>
      <button
        id={id ?? undefined}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed ${
          checked ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
        }`}>
        <span
          className={`inline-block size-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </label>
  );
}

// ======================================================
// PAGE
// ======================================================

export default function SuperAdminBrokers() {
  const [items, setItems] = useState<BrokerListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [activeFilter, setActiveFilter] = useState<'' | 'true' | 'false'>('');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BrokerDetail | null>(null);
  const [accessFor, setAccessFor] = useState<BrokerListItem | null>(null);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Search debounce
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listBrokers({
        search,
        status,
        isActive: activeFilter === '' ? undefined : activeFilter === 'true',
        page,
        pageSize: PAGE_SIZE,
      });
      setItems(res.items);
      setTotal(res.totalCount);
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

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = async (id: string) => {
    setBusyId(id);
    try {
      setEditing(await getBroker(id));
      setFormOpen(true);
    } catch {
      /* toast already */
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = async (b: BrokerListItem) => {
    const next = !b.isActive;
    if (!next && !window.confirm(`Deactivate ${b.name}? Users will not be able to connect to it.`)) return;

    setBusyId(b.id);
    try {
      await setBrokerActive(b.id, next);
      toast.success(next ? 'Broker activated.' : 'Broker deactivated.');
      await load();
    } catch {
      /* toast already */
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (b: BrokerListItem) => {
    if (!window.confirm(`Delete ${b.name}? This cannot be undone.`)) return;

    setBusyId(b.id);
    try {
      await deleteBroker(b.id);
      toast.success('Broker deleted.');
      // Aakhri row hat jaye to pichhle page par jao
      if (items.length === 1 && page > 1) setPage((p) => p - 1);
      else await load();
    } catch {
      /* toast already: jaise "kisi ka account juda hai" */
    } finally {
      setBusyId(null);
    }
  };

  // ---------- render ----------

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            <Landmark size={22} className="text-indigo-600 dark:text-indigo-400" /> Brokers
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Add brokers, choose what credentials they need, and control who can use them.
          </p>
        </div>
        <Button id="btnCreateSuperAdminBroker" onClick={openCreate}>
          <Plus size={16} /> Add broker
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <SearchInput id="txtSuperAdminBrokerSearch" value={searchInput} onChange={setSearchInput} placeholder="Search by name or code" />
        </div>
        <Select id="ddlSuperAdminBrokerStatus"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className={`${SELECT_CLASS} !w-auto min-w-[150px] flex-1 sm:flex-none`}
        >
          <option value="">All statuses</option>
          {BROKER_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {statusInfo(s).label}
            </option>
          ))}
        </Select>
        <Select id="ddlSuperAdminBrokerActiveFilter"
          value={activeFilter}
          onChange={(e) => {
            setActiveFilter(e.target.value as '' | 'true' | 'false');
            setPage(1);
          }}
          className={`${SELECT_CLASS} !w-auto min-w-[170px] flex-1 sm:flex-none`}
        >
          <option value="">Active and inactive</option>
          <option value="true">Active only</option>
          <option value="false">Inactive only</option>
        </Select>
        <Button id="btnRefreshSuperAdminBrokers" variant="outline"
          onClick={() => void load()}
          title="Refresh"
          className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </Button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800" id="tblBrokerManagement299">
            <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Broker</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Live</th>
                <th className="px-4 py-3">Available to</th>
                <th className="px-4 py-3 text-right">Order</th>
                <th className="px-4 py-3 text-right">Accounts</th>
                <th className="px-4 py-3">Created</th>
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
                    No brokers found. Click “Add broker” to create one.
                  </td>
                </tr>
              )}
              {items.map((b) => {
                const busy = busyId === b.id;
                const protectedBroker = b.code === PAPER_BROKER_CODE;
                const st = statusInfo(b.status);

                return (
                  <tr key={b.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <BrokerLogo url={b.logoUrl} name={b.name} />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900 dark:text-slate-100">{b.name}</p>
                          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{b.code}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${st.badge}`}
                      >
                        {st.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          b.isActive
                            ? 'font-medium text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }
                      >
                        {b.isActive ? 'Active' : 'Off'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {b.isAvailableToAll ? 'All businesses' : 'Selected businesses'}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-400">{b.displayOrder}</td>
                    <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-400">{b.accountCount}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{formatDate(b.createdAtIst)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-0.5">
                        {busy && <Loader2 size={16} className="mr-1 animate-spin text-slate-400 dark:text-slate-500" />}
                        <button className={ICON_BTN_CLASS} title="Edit" disabled={busy} onClick={() => void openEdit(b.id)} id="btnBrokerManagement370">
                          <Pencil size={16} />
                        </button>
                        <button
                          className={ICON_BTN_CLASS}
                          title={b.isAvailableToAll ? 'Business access (used when not available to all)' : 'Business access'}
                          disabled={busy}
                          onClick={() => setAccessFor(b)}
                         id="btnBrokerManagement373">
                          <Building2 size={16} />
                        </button>
                        <button
                          className={ICON_BTN_CLASS}
                          title={
                            protectedBroker ? 'This broker is protected' : b.isActive ? 'Deactivate' : 'Activate'
                          }
                          disabled={busy || (protectedBroker && b.isActive)}
                          onClick={() => void toggleActive(b)}
                         id="btnBrokerManagement381">
                          <Power size={16} className={b.isActive ? 'text-emerald-600 dark:text-emerald-400' : ''} />
                        </button>
                        <button
                          className={ICON_BTN_CLASS}
                          title={
                            protectedBroker
                              ? 'This broker is protected'
                              : b.accountCount > 0
                                ? 'Accounts are connected: cannot delete'
                                : 'Delete'
                          }
                          disabled={busy || protectedBroker || b.accountCount > 0}
                          onClick={() => void handleDelete(b)}
                         id="btnBrokerManagement391">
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

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
          <span>
            {total} {total === 1 ? 'broker' : 'brokers'}
          </span>
          <div className="flex items-center gap-2">
            <button disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} className={PAGER_BTN_CLASS} id="btnBrokerManagement420">
              <ChevronLeft size={16} />
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className={PAGER_BTN_CLASS}
             id="btnBrokerManagement426">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {formOpen && (
        <BrokerFormModal
          initial={editing}
          onClose={() => setFormOpen(false)}
          onChanged={() => void load()}
        />
      )}

      {accessFor && <AccessModal broker={accessFor} onClose={() => setAccessFor(null)} />}
    </div>
  );
}

// ======================================================
// CREATE / EDIT MODAL
// ======================================================

interface FieldRow extends BrokerCredentialField {
  uid: string; // React key ke liye
}

interface FormState {
  code: string;
  name: string;
  description: string;
  status: BrokerStatus;
  statusMessage: string;
  displayOrder: string;
  websiteUrl: string;
  isActive: boolean;
  isAvailableToAll: boolean;
  supportsLiveTrading: boolean;
  supportsMarketData: boolean;
  supportsHistoricalData: boolean;
  fields: FieldRow[];
}

let uidCounter = 0;
const newUid = () => `f${++uidCounter}`;

const toFieldRows = (fields: BrokerCredentialField[]): FieldRow[] => fields.map((f) => ({ ...f, uid: newUid() }));

const emptyField = (): FieldRow => ({
  uid: newUid(),
  key: '',
  label: '',
  required: true,
  isSecret: false,
  helpText: null,
  maxLength: null,
});

// Jaldi jodne ke liye aam credential fields
const FIELD_PRESETS: { label: string; field: Omit<BrokerCredentialField, 'helpText' | 'maxLength'> }[] = [
  { label: 'Client ID', field: { key: 'clientId', label: 'Client ID', required: true, isSecret: false } },
  { label: 'API key', field: { key: 'apiKey', label: 'API key', required: true, isSecret: false } },
  { label: 'API secret', field: { key: 'apiSecret', label: 'API secret', required: true, isSecret: true } },
  { label: 'TOTP secret', field: { key: 'totpSecret', label: 'TOTP secret', required: false, isSecret: true } },
];

const toForm = (b: BrokerDetail | null): FormState => ({
  code: b?.code ?? '',
  name: b?.name ?? '',
  description: b?.description ?? '',
  status: (b?.status as BrokerStatus) ?? BROKER_STATUS.Active,
  statusMessage: b?.statusMessage ?? '',
  displayOrder: String(b?.displayOrder ?? 0),
  websiteUrl: b?.websiteUrl ?? '',
  isActive: b?.isActive ?? true,
  isAvailableToAll: b?.isAvailableToAll ?? true,
  supportsLiveTrading: b?.supportsLiveTrading ?? true,
  supportsMarketData: b?.supportsMarketData ?? true,
  supportsHistoricalData: b?.supportsHistoricalData ?? false,
  fields: toFieldRows(b?.credentialFields ?? []),
});

function BrokerFormModal({initial, onClose, onChanged,}: {
  initial: BrokerDetail | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  // Banane ke baad modal khula rehta hai (edit mode mein), taaki logo upload ho sake
  const [current, setCurrent] = useState<BrokerDetail | null>(initial);
  const [form, setForm] = useState<FormState>(() => toForm(initial));
  const [saving, setSaving] = useState(false);

  const isEdit = current !== null;
  const protectedBroker = current?.code === PAPER_BROKER_CODE;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const updateField = (uid: string, patch: Partial<BrokerCredentialField>) =>
    setForm((f) => ({ ...f, fields: f.fields.map((x) => (x.uid === uid ? { ...x, ...patch } : x)) }));

  const addField = (row: FieldRow) => setForm((f) => ({ ...f, fields: [...f.fields, row] }));

  const removeField = (uid: string) => setForm((f) => ({ ...f, fields: f.fields.filter((x) => x.uid !== uid) }));

  // Form ko backend ke rules se jaanchkar request banao. Galti ho to toast dikha kar null.
  const buildRequest = (): SaveBrokerRequest | null => {
    const fail = (msg: string) => {
      toast.error(msg, { id: 'broker-form' });
      return null;
    };

    const name = form.name.trim();
    if (name.length < BROKER_LIMITS.nameMin || name.length > BROKER_LIMITS.nameMax)
      return fail(`Name must be ${BROKER_LIMITS.nameMin} to ${BROKER_LIMITS.nameMax} characters.`);

    const description = form.description.trim();
    if (description.length > BROKER_LIMITS.descriptionMax)
      return fail(`Description can be at most ${BROKER_LIMITS.descriptionMax} characters.`);

    const statusMessage = form.statusMessage.trim();
    if (statusMessage.length > BROKER_LIMITS.statusMessageMax)
      return fail(`Status message can be at most ${BROKER_LIMITS.statusMessageMax} characters.`);

    const order = Number(form.displayOrder);
    if (!Number.isInteger(order) || order < 0 || order > BROKER_LIMITS.displayOrderMax)
      return fail(`Display order must be a whole number from 0 to ${BROKER_LIMITS.displayOrderMax}.`);

    const website = form.websiteUrl.trim();
    if (website) {
      let ok = website.length <= BROKER_LIMITS.websiteMax;
      try {
        const u = new URL(website);
        ok = ok && (u.protocol === 'https:' || u.protocol === 'http:');
      } catch {
        ok = false;
      }
      if (!ok) return fail('Website must be a valid http or https link.');
    }

    const seen = new Set<string>();
    const fields: BrokerCredentialField[] = [];
    for (const f of form.fields) {
      const key = f.key.trim();
      const label = f.label.trim();
      if (!key || !label) return fail('Every credential field needs a key and a label.');
      if (seen.has(key.toLowerCase())) return fail(`Credential key "${key}" is used twice.`);
      seen.add(key.toLowerCase());

      if (f.maxLength !== null && (!Number.isInteger(f.maxLength) || f.maxLength < 1))
        return fail(`Max length for "${label}" must be a positive whole number.`);

      fields.push({
        key,
        label,
        required: f.required,
        isSecret: f.isSecret,
        helpText: f.helpText?.trim() || null,
        maxLength: f.maxLength,
      });
    }

    return {
      name,
      description: description || null,
      status: form.status,
      statusMessage: form.status === BROKER_STATUS.Active ? null : statusMessage || null,
      isActive: form.isActive,
      isAvailableToAll: form.isAvailableToAll,
      displayOrder: order,
      supportsLiveTrading: form.supportsLiveTrading,
      supportsMarketData: form.supportsMarketData,
      supportsHistoricalData: form.supportsHistoricalData,
      websiteUrl: website || null,
      credentialFields: fields,
    };
  };

  const save = async () => {
    const body = buildRequest();
    if (!body) return;

    if (!isEdit) {
      const code = form.code.trim().toUpperCase();
      if (!BROKER_LIMITS.codePattern.test(code)) {
        toast.error('Code must start with a letter and use only A-Z, 0-9 and _ (2 to 30 characters).', {
          id: 'broker-form',
        });
        return;
      }

      setSaving(true);
      try {
        const created = await createBroker({ ...body, code });
        toast.success('Broker created. You can now upload a logo.');
        setCurrent(created);
        setForm(toForm(created));
        onChanged();
      } catch {
        /* toast already */
      } finally {
        setSaving(false);
      }
      return;
    }

    setSaving(true);
    try {
      await updateBroker(current.id, body);
      toast.success('Broker updated.');
      onChanged();
      onClose();
    } catch {
      /* toast already */
    } finally {
      setSaving(false);
    }
  };

  const showStatusMessage = form.status !== BROKER_STATUS.Active;
  const checkClass = 'size-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800';

  return (
    <div className={MODAL_OVERLAY_CLASS}>
      <div className={`${MODAL_CLASS} max-w-3xl`}>
        <div className={MODAL_HEADER_CLASS}>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {isEdit ? `Edit broker: ${current.name}` : 'Add broker'}
          </h2>
          <button onClick={onClose} className={CLOSE_BTN_CLASS} id="btnBrokerManagement659">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-6 px-5 py-4">
          {protectedBroker && (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
              This broker is protected. It must stay active, available to all and in Active status.
            </p>
          )}

          {/* Basics */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS} id="lblBrokerManagement674">Code</label>
              <Input id="txtBrokerInternalCode"
                className={`${INPUT_CLASS} font-mono uppercase`}
                value={form.code}
                maxLength={30}
                disabled={isEdit}
                onChange={(e) => set('code', e.target.value.toUpperCase())}
                placeholder="e.g. ZERODHA"
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {isEdit ? 'The code cannot be changed.' : 'Capital letters, numbers and _ only. Cannot be changed later.'}
              </p>
            </div>
            <div>
              <label className={LABEL_CLASS} id="lblBrokerManagement688">Name</label>
              <Input id="txtBrokerDisplayName"
                className={INPUT_CLASS}
                value={form.name}
                maxLength={BROKER_LIMITS.nameMax}
                onChange={(e) => set('name', e.target.value)}
                placeholder="e.g. Zerodha"
              />
            </div>
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS} id="lblBrokerManagement698">Description</label>
              <Textarea id="txtBrokerDescription"
                className={INPUT_CLASS}
                rows={2}
                maxLength={BROKER_LIMITS.descriptionMax}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Shown to users when they pick a broker"
              />
            </div>
            <div>
              <label className={LABEL_CLASS} id="lblBrokerManagement709">Website</label>
              <Input id="txtBrokerWebsite"
                className={INPUT_CLASS}
                value={form.websiteUrl}
                maxLength={BROKER_LIMITS.websiteMax}
                onChange={(e) => set('websiteUrl', e.target.value)}
                placeholder="https://"
              />
            </div>
            <div>
              <label className={LABEL_CLASS} id="lblBrokerManagement719">Display order</label>
              <Input id="numBrokerDisplayOrder"
                className={INPUT_CLASS}
                type="number"
                min={0}
                max={BROKER_LIMITS.displayOrderMax}
                value={form.displayOrder}
                onChange={(e) => set('displayOrder', e.target.value)}
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Smaller numbers show first.</p>
            </div>
          </div>

          {/* Status */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS} id="lblBrokerManagement735">Status</label>
              <Select id="ddlBrokerAdminStatus"
                className={`${INPUT_CLASS}`}
                value={form.status}
                disabled={protectedBroker}
                onChange={(e) => set('status', e.target.value as BrokerStatus)}
              >
                {BROKER_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {statusInfo(s).label}
                  </option>
                ))}
              </Select>
            </div>
            {showStatusMessage && (
              <div>
                <label className={LABEL_CLASS} id="lblBrokerManagement751">Status message</label>
                <Input id="txtBrokerStatusMessage"
                  className={INPUT_CLASS}
                  value={form.statusMessage}
                  maxLength={BROKER_LIMITS.statusMessageMax}
                  onChange={(e) => set('statusMessage', e.target.value)}
                  placeholder="e.g. Back by 6 PM"
                />
              </div>
            )}
          </div>

          {/* Switches */}
          <div className="grid gap-x-8 gap-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800 sm:grid-cols-2">
            <Switch label="Active" checked={form.isActive} disabled={protectedBroker} onChange={(v) => set('isActive', v)} id="swtBrokerManagement765" />
            <Switch
              label="Available to all businesses"
              checked={form.isAvailableToAll}
              disabled={protectedBroker}
              onChange={(v) => set('isAvailableToAll', v)}
            id="swtBrokerManagement766" />
            <Switch
              label="Supports live trading"
              checked={form.supportsLiveTrading}
              onChange={(v) => set('supportsLiveTrading', v)}
            id="swtBrokerManagement772" />
            <Switch
              label="Supports market data"
              checked={form.supportsMarketData}
              onChange={(v) => set('supportsMarketData', v)}
            id="swtBrokerManagement777" />
            <Switch
              label="Supports historical data"
              checked={form.supportsHistoricalData}
              onChange={(v) => set('supportsHistoricalData', v)}
            id="swtBrokerManagement782" />
          </div>

          {/* Credential fields */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Credential fields</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  What a user must enter to connect this broker. Mark secrets so they are never shown again.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {FIELD_PRESETS.map((p) => {
                  const exists = form.fields.some((f) => f.key.toLowerCase() === p.field.key.toLowerCase());
                  return (
                    <button
                      key={p.label}
                      type="button"
                      disabled={exists}
                      onClick={() => addField({ ...p.field, uid: newUid(), helpText: null, maxLength: null })}
                      className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                     id="btnBrokerManagement802">
                      + {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {form.fields.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                No credential fields. Users will connect this broker without entering anything.
              </p>
            ) : (
              <div className="space-y-3">
                {form.fields.map((f) => (
                  <div
                    key={f.uid}
                    className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                  >
                    <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                      <input
                        className={`${INPUT_CLASS} font-mono`}
                        value={f.key}
                        onChange={(e) => updateField(f.uid, { key: e.target.value })}
                        placeholder="key (e.g. apiKey)"
                        aria-label="Field key"
                      id="txtBrokerManagement828" />
                      <input
                        className={INPUT_CLASS}
                        value={f.label}
                        onChange={(e) => updateField(f.uid, { label: e.target.value })}
                        placeholder="Label shown to user"
                        aria-label="Field label"
                      id="txtBrokerManagement835" />
                      <button
                        type="button"
                        onClick={() => removeField(f.uid)}
                        title="Remove field"
                        className={`${ICON_BTN_CLASS} self-center justify-self-end`}
                       id="btnBrokerManagement842">
                        <Trash2 size={16} className="text-rose-600 dark:text-rose-400" />
                      </button>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_8rem]">
                      <input
                        className={INPUT_CLASS}
                        value={f.helpText ?? ''}
                        onChange={(e) => updateField(f.uid, { helpText: e.target.value })}
                        placeholder="Help text (optional)"
                        aria-label="Help text"
                      id="txtBrokerManagement852" />
                      <input
                        className={INPUT_CLASS}
                        type="number"
                        min={1}
                        value={f.maxLength ?? ''}
                        onChange={(e) =>
                          updateField(f.uid, { maxLength: e.target.value === '' ? null : Number(e.target.value) })
                        }
                        placeholder="Max length"
                        aria-label="Max length"
                      id="txtBrokerManagement859" />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-700 dark:text-slate-300">
                      <label className="inline-flex items-center gap-2" id="lblBrokerManagement872">
                        <input
                          type="checkbox"
                          className={checkClass}
                          checked={f.required}
                          onChange={(e) => updateField(f.uid, { required: e.target.checked })}
                        id="txtBrokerManagement873" />
                        Required
                      </label>
                      <label className="inline-flex items-center gap-2" id="lblBrokerManagement881">
                        <input
                          type="checkbox"
                          className={checkClass}
                          checked={f.isSecret}
                          onChange={(e) => updateField(f.uid, { isSecret: e.target.checked })}
                        id="txtBrokerManagement882" />
                        Secret (hidden, never shown again)
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => addField(emptyField())}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
             id="btnBrokerManagement896">
              <Plus size={14} /> Add custom field
            </button>
          </div>

          {/* Logo: broker ban jaane ke baad */}
          {isEdit ? (
            <LogoSection
              broker={current}
              onUpdated={(updated) => {
                setCurrent(updated);
                onChanged();
              }}
            />
          ) : (
            <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-400">
              You can upload a logo right after the broker is created.
            </p>
          )}
        </div>

        <div className={MODAL_FOOTER_CLASS}>
          <Button id="btnCancelBrokerEdit" variant="outline" onClick={onClose} disabled={saving}>
            {isEdit ? 'Close' : 'Cancel'}
          </Button>
          <Button id="btnSaveBroker" onClick={() => void save()} disabled={saving}>
            {saving && <Loader2 size={14} className="animate-spin" />}
            {isEdit ? 'Save changes' : 'Create broker'}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ======================================================
// LOGO
// ======================================================

function LogoSection({ broker, onUpdated }: { broker: BrokerDetail; onUpdated: (b: BrokerDetail) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const onPick = async (file: File | undefined) => {
    if (!file) return;

    if (!(BROKER_LIMITS.logoTypes as readonly string[]).includes(file.type)) {
      toast.error('Logo must be a PNG, JPEG or WEBP image.', { id: 'logo' });
      return;
    }
    if (file.size > BROKER_LIMITS.logoMaxBytes) {
      toast.error('Logo is too large (maximum 512 KB).', { id: 'logo' });
      return;
    }

    setBusy(true);
    try {
      onUpdated(await uploadBrokerLogo(broker.id, file));
      toast.success('Logo uploaded.');
    } catch {
      /* toast already */
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = ''; // wahi file dobara chunne par bhi chale
    }
  };

  const remove = async () => {
    if (!window.confirm('Remove the logo?')) return;
    setBusy(true);
    try {
      onUpdated(await removeBrokerLogo(broker.id));
      toast.success('Logo removed.');
    } catch {
      /* toast already */
    } finally {
      setBusy(false);
    }
  };

  const hasLogo = Boolean(broker.logoUrl);

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
      {hasLogo ? (
        <BrokerLogo url={broker.logoUrl} name={broker.name} size="size-16" />
      ) : (
        <span className="flex size-16 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
          <ImageIcon size={26} aria-hidden="true" />
        </span>
      )}

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Logo</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">PNG, JPEG or WEBP, up to 512 KB.</p>
      </div>

      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={BROKER_LIMITS.logoTypes.join(',')}
          className="hidden"
          onChange={(e) => void onPick(e.target.files?.[0])}
        id="txtBrokerManagement998" />
        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className={OUTLINE_BTN_CLASS} id="btnBrokerManagement1005">
          <span className="inline-flex items-center gap-1.5">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {hasLogo ? 'Replace' : 'Upload'}
          </span>
        </button>
        {hasLogo && (
          <button type="button" disabled={busy} onClick={() => void remove()} className={OUTLINE_BTN_CLASS} id="btnBrokerManagement1012">
            Remove
          </button>
        )}
      </div>
    </div>
  );
}

// ======================================================
// BUSINESS ACCESS MODAL
// ======================================================

const GUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function AccessModal({ broker, onClose }: { broker: BrokerListItem; onClose: () => void }) {
  const [rows, setRows] = useState<BrokerBusinessAccess[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newBusinessId, setNewBusinessId] = useState('');

  useEffect(() => {
    listBrokerBusinessAccess(broker.id)
      .then(setRows)
      .catch(onClose)
      .finally(() => setLoading(false));
  }, [broker.id, onClose]);

  const change = async (businessId: string, isEnabled: boolean) => {
    setBusyId(businessId);
    try {
      setRows(await setBrokerBusinessAccess(broker.id, businessId, isEnabled));
      toast.success(isEnabled ? 'Access granted.' : 'Access removed.');
    } catch {
      /* toast already */
    } finally {
      setBusyId(null);
    }
  };

  const grantNew = async () => {
    const id = newBusinessId.trim();
    if (!GUID_PATTERN.test(id)) {
      toast.error('Enter a valid business ID.', { id: 'access-id' });
      return;
    }
    await change(id, true);
    setNewBusinessId('');
  };

  const sorted = useMemo(() => [...rows].sort((a, b) => a.businessName.localeCompare(b.businessName)), [rows]);

  return (
    <div className={MODAL_OVERLAY_CLASS}>
      <div className={`${MODAL_CLASS} max-w-lg`}>
        <div className={MODAL_HEADER_CLASS}>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Business access: {broker.name}</h2>
          <button onClick={onClose} className={CLOSE_BTN_CLASS} id="btnBrokerManagement1069">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <p
            className={`rounded-lg p-3 text-xs ${
              broker.isAvailableToAll
                ? 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                : 'bg-slate-50 text-slate-600 dark:bg-slate-800/60 dark:text-slate-400'
            }`}
          >
            {broker.isAvailableToAll
              ? 'This broker is available to all businesses, so this list is not used right now. It applies when you turn off “Available to all businesses”.'
              : 'Only the businesses switched on below can use this broker.'}
          </p>

          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="animate-spin text-indigo-600 dark:text-indigo-400" size={22} />
            </div>
          ) : sorted.length === 0 ? (
            <p className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">
              No business has been given access yet.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {sorted.map((r) => (
                <li key={r.businessId} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{r.businessName}</p>
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{r.businessCode}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {busyId === r.businessId && <Loader2 size={14} className="animate-spin text-slate-400" />}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={r.isEnabled}
                      aria-label={`Access for ${r.businessName}`}
                      disabled={busyId === r.businessId}
                      onClick={() => void change(r.businessId, !r.isEnabled)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:opacity-60 ${
                        r.isEnabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                     id="btnBrokerManagement1105">
                      <span
                        className={`inline-block size-4 rounded-full bg-white shadow transition-transform ${
                          r.isEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {/* Naye business ko access dene ke liye uski ID */}
          <div>
            <label className={LABEL_CLASS} id="lblBrokerManagement1130">Give access to another business</label>
            <div className="flex gap-2">
              <input
                className={`${INPUT_CLASS} font-mono text-xs`}
                value={newBusinessId}
                onChange={(e) => setNewBusinessId(e.target.value)}
                placeholder="Business ID"
              id="txtBrokerManagement1132" />
              <button type="button" disabled={busyId !== null} onClick={() => void grantNew()} className={PRIMARY_BTN_CLASS} id="btnBrokerManagement1138">
                Grant
              </button>
            </div>
          </div>
        </div>

        <div className={MODAL_FOOTER_CLASS}>
          <button onClick={onClose} className={OUTLINE_BTN_CLASS} id="btnBrokerManagement1146">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

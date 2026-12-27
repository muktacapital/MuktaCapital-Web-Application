// src/pages/trader/TraderBrokers.tsx
// Route: /trader/brokers
// Data aur API calls '../api/TraderBrokers' se aate hain.
// Styling: Tailwind + dark: classes (<html class="dark">).
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Landmark,
  Loader2,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
  X,
  type LucideIcon,
} from 'lucide-react';

import {
  ACCOUNT_STATUS,
  BROKER_CATALOG_STATUS,
  LABEL_MAX_LENGTH,
  connectBroker,
  disconnectBrokerAccount,
  listBrokerAccounts,
  listBrokerCatalog,
  resolveLogoUrl,
  setBrokerAccountActive,
  updateBrokerAccount,
  type BrokerAccount,
  type BrokerCatalogItem,
} from '../api/TraderBrokers';
import { useAuth } from '../../../store/useAuth';
import { maskClientId } from '../api/TraderDashboard';
import { Button, SearchInput, Select } from '../../../design-system';

// ======================================================
// HELPERS
// ======================================================

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/30';
const SELECT_CLASS =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/30';
const LABEL_CLASS = 'mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300';
const ICON_BTN_CLASS =
  'rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100';

// Tailwind ko poori class chahiye, isliye har rang alag likha hai
const ACCENT_GRADIENTS = [
  'from-indigo-600 to-indigo-900',
  'from-emerald-600 to-emerald-900',
  'from-sky-600 to-sky-900',
  'from-amber-600 to-amber-900',
  'from-rose-600 to-rose-900',
  'from-violet-600 to-violet-900',
];

const gradientFor = (code: string) =>
  ACCENT_GRADIENTS[Array.from(code).reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % ACCENT_GRADIENTS.length];

const STATUS_STYLE: Record<string, { label: string; badge: string; dot: string }> = {
  [ACCOUNT_STATUS.Connected]: {
    label: 'Connected',
    badge:
      'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
    dot: 'bg-emerald-500',
  },
  [ACCOUNT_STATUS.Pending]: {
    label: 'Pending',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
    dot: 'bg-amber-500',
  },
  [ACCOUNT_STATUS.Disabled]: {
    label: 'Disabled',
    badge: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
    dot: 'bg-slate-400',
  },
};

// Anjaan status bhi padhne layak dikhe (jaise "TokenExpired" -> "Token Expired")
const statusStyle = (status: string) =>
  STATUS_STYLE[status] ?? {
    ...STATUS_STYLE[ACCOUNT_STATUS.Disabled],
    label: status.replace(/([a-z])([A-Z])/g, '$1 $2'),
  };

interface ActivityItem {
  id: string;
  account: BrokerAccount;
  message: string;
  atUtc: string;
  Icon: LucideIcon;
  cls: string;
}

// Activity ka koi endpoint nahi hai, isliye account ki timestamps se banate hain
const buildActivity = (accounts: BrokerAccount[]): ActivityItem[] =>
  accounts
    .flatMap((account) => {
      const events = [
        { key: 'added', at: account.createdAtIst, message: 'Account added', Icon: Plus, cls: 'text-slate-500 dark:text-slate-400' },
        { key: 'updated', at: account.updatedAtIst, message: 'Account updated', Icon: Pencil, cls: 'text-slate-500 dark:text-slate-400' },
        { key: 'connected', at: account.lastConnectedAtIst, message: 'Connected', Icon: CheckCircle2, cls: 'text-emerald-600 dark:text-emerald-400' },
        { key: 'verified', at: account.lastVerifiedAtIst, message: 'Verified', Icon: CheckCircle2, cls: 'text-emerald-600 dark:text-emerald-400' },
      ];
      return events.flatMap(({ key, at, message, Icon, cls }) =>
        at ? [{ id: `${account.id}-${key}`, account, message, atUtc: at, Icon, cls }] : [],
      );
    })
    .sort((a, b) => new Date(b.atUtc).getTime() - new Date(a.atUtc).getTime());

const formatDateTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '—';

/** "in 5h 12m" ya "2h 3m ago" */
const relative = (iso: string): string => {
  const diff = new Date(iso).getTime() - Date.now();
  const mins = Math.round(Math.abs(diff) / 60_000);
  const text = mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
  return diff >= 0 ? `in ${text}` : `${text} ago`;
};

// Backend ka message ho to wahi dikhao. Toast id = message, taaki double toast na bane.
const showError = (e: unknown) => {
  const data = (e as { response?: { data?: { message?: string; detail?: string; title?: string } } })?.response?.data;
  const message =
    data?.message ??
    data?.detail ??
    data?.title ??
    (e instanceof Error ? e.message : 'Something went wrong. Please try again.');
  toast.error(message, { id: message });
};

function BrokerAvatar({ name, code, logoUrl }: { name: string; code: string; logoUrl: string | null }) {
  const src = resolveLogoUrl(logoUrl);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (src && src !== failedSrc) {
    return (
      <img
        src={src}
        alt=""
        onError={() => setFailedSrc(src)}
        className="size-9 shrink-0 rounded-full bg-white object-contain ring-1 ring-slate-200 dark:ring-slate-700"
      />
    );
  }
  return (
    <span
      className={`flex size-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br text-sm font-bold text-white ${gradientFor(code)}`}
      aria-hidden="true"
    >
      {name.charAt(0)}
    </span>
  );
}

// ======================================================
// PAGE
// ======================================================

export default function TraderBrokers() {
  // Login wale user ka naam (context se): label na ho to row par yahi dikhega
  const { user } = useAuth();
  const loggedInName = (user?.fullName ?? 'Trader').trim().toUpperCase();

  const [accounts, setAccounts] = useState<BrokerAccount[]>([]);
  const [catalog, setCatalog] = useState<BrokerCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [busyId, setBusyId] = useState<string | null>(null);
  // null = band, 'add' = naya broker, account = edit
  const [modal, setModal] = useState<'add' | BrokerAccount | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    // Alag-alag, taaki catalog fail ho to bhi accounts dikhein
    const [accs, cat] = await Promise.allSettled([listBrokerAccounts(), listBrokerCatalog()]);
    if (accs.status === 'fulfilled') setAccounts(accs.value);
    else showError(accs.reason);
    if (cat.status === 'fulfilled') setCatalog(cat.value);
    else showError(cat.reason);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // ---------- stats ----------
  const stats = useMemo(
    () => ({
      total: accounts.length,
      connected: accounts.filter((a) => a.status === ACCOUNT_STATUS.Connected).length,
      attention: accounts.filter((a) => a.status !== ACCOUNT_STATUS.Connected && a.status !== ACCOUNT_STATUS.Disabled)
        .length,
      active: accounts.filter((a) => a.isActive).length,
    }),
    [accounts],
  );

  const activity = useMemo(() => buildActivity(accounts), [accounts]);

  // Filter mein known status + backend se aaye naye status
  const statusOptions = useMemo(
    () => Array.from(new Set([...Object.values(ACCOUNT_STATUS), ...accounts.map((a) => a.status)])),
    [accounts],
  );

  // ---------- filter ----------
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return accounts.filter((a) => {
      if (statusFilter && a.status !== statusFilter) return false;
      if (!term) return true;
      return [a.brokerName, a.label, a.clientCode].some((v) => (v ?? '').toLowerCase().includes(term));
    });
  }, [accounts, statusFilter, search]);

  // ---------- actions ----------
  const runAction = async (id: string, fn: () => Promise<unknown>, successMsg: string) => {
    setBusyId(id);
    try {
      await fn();
      toast.success(successMsg);
      await load();
    } catch (e) {
      showError(e);
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = (a: BrokerAccount) => {
    const client = a.clientCode ? ` (${maskClientId(a.clientCode)})` : '';
    if (!window.confirm(`Remove ${a.brokerName}${client}? Saved credentials will be deleted permanently.`)) return;
    void runAction(a.id, () => disconnectBrokerAccount(a.id), 'Broker removed.');
  };

  // ---------- render ----------
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            <Landmark size={22} className="text-indigo-600 dark:text-indigo-400" /> Brokers
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Connect your broker accounts, update credentials and choose which ones are active.
          </p>
        </div>
        <Button id="btnAddBroker"
          onClick={() => setModal('add')}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus size={16} /> Add broker
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Brokers" value={String(stats.total)} />
        <StatCard label="Connected" value={String(stats.connected)} tone="good" />
        <StatCard label="Need attention" value={String(stats.attention)} tone={stats.attention > 0 ? 'warn' : 'plain'} />
        <StatCard label="Active" value={String(stats.active)} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <SearchInput id="txtBrokerSearch" value={search} onChange={setSearch} placeholder="Search by broker, label or client ID" />
        </div>
        <Select
  id="ddlBrokerStatusFilter"
  value={statusFilter}
  onChange={(e) => setStatusFilter(e.target.value)}
  className={`${SELECT_CLASS} !w-auto min-w-[150px] flex-1 sm:flex-none`}
>
  <option value="">All statuses</option>
  {statusOptions.map((s) => (
    <option key={s} value={s}>
      {statusStyle(s).label}
    </option>
  ))}
</Select>
        <Button id="btnRefreshBrokerAccounts" variant="outline"
          onClick={() => void load()}
          title="Refresh"
          className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </Button>
      </div>

      {/* Accounts table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Broker</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Session</th>
                <th className="px-4 py-3">Trading</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading && accounts.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400 dark:text-slate-500">
                    <Loader2 className="mx-auto animate-spin" size={20} />
                  </td>
                </tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500 dark:text-slate-400">
                    {accounts.length === 0
                      ? 'No broker is connected yet. Click “Add broker” to connect one.'
                      : 'No brokers match your filters.'}
                  </td>
                </tr>
              )}
              {filtered.map((a) => {
                const busy = busyId === a.id;
                const st = statusStyle(a.status);
                const needsLogin = a.status !== ACCOUNT_STATUS.Connected && a.status !== ACCOUNT_STATUS.Disabled;
                const expired = a.tokenExpiresAtUtc !== null && new Date(a.tokenExpiresAtUtc).getTime() < Date.now();

                return (
                  <tr key={a.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/50">
                    {/* Broker */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <BrokerAvatar name={a.brokerName} code={a.brokerCode} logoUrl={a.logoUrl} />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900 dark:text-slate-100">{a.brokerName}</p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">{a.brokerCode}</p>
                        </div>
                      </div>
                    </td>

                    {/* Account */}
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs tracking-wider text-slate-700 dark:text-slate-300">
                        {a.clientCode ? maskClientId(a.clientCode) : '—'}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">{a.label || loggedInName}</p>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${st.badge}`}
                      >
                        <span className={`size-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                      {a.statusMessage && (
                        <p className="mt-1 line-clamp-2 max-w-[220px] text-xs text-slate-500 dark:text-slate-400" title={a.statusMessage}>
                          {a.statusMessage}
                        </p>
                      )}
                    </td>

                    {/* Session */}
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {a.tokenExpiresAtUtc && (
                        <p>
                          {expired ? 'Expired' : 'Expires'} {relative(a.tokenExpiresAtUtc)}
                        </p>
                      )}
                      {a.lastConnectedAtIst ? (
                        <p className="text-slate-400 dark:text-slate-500">
                          Last login {formatDateTime(a.lastConnectedAtIst)}
                        </p>
                      ) : (
                        !a.tokenExpiresAtUtc && '—'
                      )}
                    </td>

                    {/* Active */}
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={
                          a.isActive
                            ? 'font-medium text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }
                      >
                        {a.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-0.5">
                        {busy && <Loader2 size={16} className="mr-1 animate-spin text-slate-400 dark:text-slate-500" />}

                        {needsLogin && (
                          <button
                            className="mr-1 inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900 hover:bg-amber-200 disabled:opacity-40 dark:bg-amber-500/20 dark:text-amber-200 dark:hover:bg-amber-500/30"
                            disabled={busy}
                            onClick={() => setModal(a)}
                          >
                            <KeyRound size={12} aria-hidden="true" /> Update keys
                          </button>
                        )}

                        <button className={ICON_BTN_CLASS} title="Edit account" disabled={busy} onClick={() => setModal(a)}>
                          <Pencil size={16} />
                        </button>
                        <button
                          className={ICON_BTN_CLASS}
                          title={a.isActive ? 'Deactivate' : 'Activate'}
                          disabled={busy}
                          onClick={() =>
                            void runAction(
                              a.id,
                              () => setBrokerAccountActive(a.id, !a.isActive),
                              a.isActive ? 'Broker deactivated.' : 'Broker activated.',
                            )
                          }
                        >
                          {a.isActive ? (
                            <Power size={16} className="text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Ban size={16} />
                          )}
                        </button>
                        <button className={ICON_BTN_CLASS} title="Remove broker" disabled={busy} onClick={() => handleRemove(a)}>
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
          {filtered.length} of {accounts.length} {accounts.length === 1 ? 'broker' : 'brokers'}
        </div>
      </div>

      {/* Recent activity */}
      <section
        aria-labelledby="activity-title"
        className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 id="activity-title" className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
          Recent activity
        </h2>

        {activity.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">No activity yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {activity.slice(0, 8).map(({ id, account, message, atUtc, Icon, cls }) => (
              <li key={id} className="flex items-start gap-3 py-2.5">
                <Icon size={16} className={`mt-0.5 shrink-0 ${cls}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-800 dark:text-slate-200">
                    <span className="font-medium">{account.brokerName}</span>{' '}
                    {account.clientCode && (
                      <span className="text-slate-500 dark:text-slate-400">({maskClientId(account.clientCode)}) </span>
                    )}
                    · {message}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs text-slate-400 dark:text-slate-500" title={formatDateTime(atUtc)}>
                  <Clock size={12} aria-hidden="true" /> {relative(atUtc)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {modal && (
        <BrokerModal
          catalog={catalog}
          account={modal === 'add' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            void load();
          }}
        />
      )}
    </div>
  );
}

// ======================================================
// STAT CARD
// ======================================================

function StatCard({ label, value, tone = 'plain' }: { label: string; value: string; tone?: 'plain' | 'good' | 'warn' }) {
  const color =
    tone === 'good'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'warn'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-slate-900 dark:text-slate-100';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`mt-1 text-xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}

// ======================================================
// ADD / EDIT BROKER MODAL
// ======================================================

export function BrokerModal({
  catalog,
  account,
  initialBrokerId,
  onClose,
  onSaved,
}: {
  catalog: BrokerCatalogItem[];
  account: BrokerAccount | null;
  initialBrokerId?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = account !== null;
  const firstActive = catalog.find((b) => b.status === BROKER_CATALOG_STATUS.Active);

  const [brokerId, setBrokerId] = useState(account?.brokerId ?? initialBrokerId ?? firstActive?.id ?? '');
  const [label, setLabel] = useState(account?.label ?? '');
  const [values, setValues] = useState<Record<string, string>>({});
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  const broker = catalog.find((b) => b.id === brokerId);
  const fields = broker?.requiresCredentials ? broker.credentialFields : [];

  const save = async () => {
    // Sirf bhari hui values bhejo: edit mein khali = purani value
    const credentials: Record<string, string> = {};
    for (const f of fields) {
      const value = (values[f.key] ?? '').trim();
      if (value) credentials[f.key] = value;
      else if (f.required && !account?.configuredFields.includes(f.key)) {
        toast.error(`Please enter ${f.label}.`, { id: `b-${f.key}` });
        return;
      }
    }
    const hasCredentials = Object.keys(credentials).length > 0;
    const newLabel = label.trim();

    setSaving(true);
    try {
      if (account) {
        await updateBrokerAccount(account.id, {
          label: newLabel === (account.label ?? '') ? null : newLabel,
          credentials: hasCredentials ? credentials : null,
        });
        toast.success('Broker updated.');
      } else {
        await connectBroker({
          brokerId,
          label: newLabel || null,
          credentials: hasCredentials ? credentials : null,
        });
        toast.success(`${broker?.name ?? 'Broker'} added.`);
      }
      onSaved();
    } catch (e) {
      showError(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 dark:bg-black/60">
      <div className="my-8 w-full max-w-md rounded-2xl bg-white shadow-xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {isEdit ? `Edit ${account.brokerName}` : 'Add broker'}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          {!isEdit && (
            <div>
              <label className={LABEL_CLASS}>Broker</label>
              <select
                className={INPUT_CLASS}
                value={brokerId}
                onChange={(e) => {
                  setBrokerId(e.target.value);
                  setValues({});
                  setVisible({});
                }}
              >
                {!firstActive && <option value="">No broker available</option>}
                {catalog.map((b) => (
                  <option key={b.id} value={b.id} disabled={b.status !== BROKER_CATALOG_STATUS.Active}>
                    {b.name}
                    {b.status === BROKER_CATALOG_STATUS.ComingSoon && ' (Coming soon)'}
                    {b.status === BROKER_CATALOG_STATUS.Maintenance && ' (Maintenance)'}
                  </option>
                ))}
              </select>
            </div>
          )}

          {broker?.statusMessage && (
            <p className="text-xs text-amber-700 dark:text-amber-300">{broker.statusMessage}</p>
          )}

          <div>
            <label className={LABEL_CLASS}>Label (optional)</label>
            <input
              className={INPUT_CLASS}
              value={label}
              maxLength={LABEL_MAX_LENGTH}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. My main account"
              autoComplete="off"
            />
          </div>

          {fields.map((f) => {
            const saved = account?.configuredFields.includes(f.key) ?? false;
            return (
              <div key={f.key}>
                <label className={LABEL_CLASS} htmlFor={`cred-${f.key}`}>
                  {f.label}
                  {!f.required && ' (optional)'}
                </label>
                <div className="relative">
                  <input
                    id={`cred-${f.key}`}
                    className={`${INPUT_CLASS} ${f.isSecret ? 'pr-10' : ''}`}
                    type={f.isSecret && !visible[f.key] ? 'password' : 'text'}
                    value={values[f.key] ?? ''}
                    maxLength={f.maxLength ?? undefined}
                    onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                    placeholder={saved ? 'Saved. Leave blank to keep it' : ''}
                    autoComplete={f.isSecret ? 'new-password' : 'off'}
                  />
                  {f.isSecret && (
                    <button
                      type="button"
                      onClick={() => setVisible((v) => ({ ...v, [f.key]: !v[f.key] }))}
                      aria-label={visible[f.key] ? `Hide ${f.label}` : `Show ${f.label}`}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      {visible[f.key] ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  )}
                </div>
                {f.helpText && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{f.helpText}</p>}
              </div>
            );
          })}

          <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-400">
            Your keys are used only to connect to the broker and are never shown again after you save.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800">
          <button
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={() => void save()}
            disabled={saving || (!isEdit && !broker)}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {isEdit ? 'Save changes' : 'Connect broker'}
          </button>
        </div>
      </div>
    </div>
  );
}

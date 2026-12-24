
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Check, ChevronDown, LayoutDashboard, Loader2, Plus, Power, PowerOff, Wifi, Zap } from 'lucide-react';
import {
  accentFor,
  connectBroker,
  disconnectBrokerAccount,
  loadDashboard,
  maskClientId,
  type BrokerAccent,
  type BrokerAccount,
  type BrokerCatalogItem,
} from '../api/TraderDashboard';
import { ACCOUNT_STATUS, BROKER_CATALOG_STATUS } from '../api/TraderBrokers';
import { useAuth } from '../../../store/useAuth';
import { BrokerModal } from './TraderBrokers';

const ACCENT_GRADIENT: Record<BrokerAccent, string> = {
  indigo: 'from-indigo-600 to-indigo-900',
  emerald: 'from-emerald-600 to-emerald-900',
  sky: 'from-sky-600 to-sky-900',
  amber: 'from-amber-600 to-amber-900',
  rose: 'from-rose-600 to-rose-900',
  violet: 'from-violet-600 to-violet-900',
};

// Asli ATM card ka anupaat (1.586 : 1), kone gol, halki chamak aur parchhai
const ATM_CARD =
  'group relative isolate block aspect-[1.586/1] w-full overflow-hidden rounded-2xl px-5 py-4 text-white shadow-xl shadow-slate-900/30 ring-1 ring-inset ring-white/15 transition duration-200 hover:-translate-y-0.5 dark:shadow-black/60 dark:brightness-95';

// "Add broker" card: dashed kinaara, light mein halka, dark mein gehra
const ATM_ADD_CARD =
  'group relative isolate block aspect-[1.586/1] w-full cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed border-slate-400 bg-linear-to-br from-slate-50 to-slate-200 px-5 py-4 text-left text-slate-700 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 aria-expanded:border-indigo-500 dark:border-slate-600 dark:from-slate-800 dark:to-slate-900 dark:text-slate-300 dark:hover:border-indigo-400 dark:aria-expanded:border-indigo-400 dark:focus-visible:ring-offset-slate-950';

// Ubhre hue akshar (embossed), jaise card par chhape hote hain
const EMBOSS =
  'uppercase tracking-wider [text-shadow:0_1px_0_rgb(255_255_255/0.25),0_-1px_1px_rgb(0_0_0/0.45)]';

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

/** Card ke andar roshni ke do dhabbe aur hover par guzarti chamak (sirf sajawat) */
function CardShine({
  blobTop = 'bg-white/25',
  blobBottom = 'bg-white/10',
}: {
  blobTop?: string;
  blobBottom?: string;
}) {
  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-10 -top-12 -z-10 size-44 rounded-full blur-2xl ${blobTop}`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-16 -left-10 -z-10 size-48 rounded-full blur-2xl ${blobBottom}`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-1/2 -z-10 w-1/3 -skew-x-12 bg-white/10 opacity-0 transition duration-700 group-hover:translate-x-[420%] group-hover:opacity-100"
      />
    </>
  );
}

/** Sunehri chip, beech ki lakeeron ke saath */
function Chip({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative h-8 w-10 rounded-md bg-linear-to-br from-amber-200 via-yellow-500 to-amber-200 ring-1 ring-inset ring-amber-900/30 ${className}`}
    >
      <span className="absolute inset-x-0 top-1/2 h-px bg-amber-900/40" />
      <span className="absolute inset-y-0 left-1/3 w-px bg-amber-900/40" />
      <span className="absolute inset-y-0 left-2/3 w-px bg-amber-900/40" />
    </div>
  );
}

const isReady = (a: BrokerAccount) => a.isActive && a.status === ACCOUNT_STATUS.Connected;

export default function TraderDashboard() {
  const { user } = useAuth();
  const loggedInName = (user?.fullName ?? 'Trader').trim().toUpperCase();

  const [accounts, setAccounts] = useState<BrokerAccount[]>([]);
  const [catalog, setCatalog] = useState<BrokerCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [formBrokerId, setFormBrokerId] = useState<string | null>(null);
  const [engineOn, setEngineOn] = useState(false);

  //const addedIds = useMemo(() => new Set(accounts.map((a) => a.brokerId)), [accounts]);
  const addedIds = useMemo(
    () => new Set(
      accounts
        .filter((a) => a.isActive)
        .map((a) => a.brokerId)
    ),
    [accounts]
  );
  const noBroker = accounts.length === 0;
  const readyCount = accounts.filter(isReady).length;
  const engineRunning = engineOn && readyCount > 0;

  const load = useCallback(async () => {
    const [accs, cat] = await loadDashboard();
    if (accs.status === 'fulfilled') setAccounts(accs.value);
    else showError(accs.reason);
    if (cat.status === 'fulfilled') setCatalog(cat.value);
    else showError(cat.reason);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // ---------- actions ----------

  const connect = async (broker: BrokerCatalogItem) => {
    // Credentials chahiye to form kholo
    if (broker.requiresCredentials) {
      setFormBrokerId(broker.id);
      return;
    }
    setBusy(true);
    try {
      await connectBroker({ brokerId: broker.id });
      toast.success(`${broker.name} added.`);
      setPickerOpen(false);
      await load();
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async (account: BrokerAccount) => {
    if (!window.confirm(`Disconnect ${account.brokerName}? Saved credentials will be deleted permanently.`)) return;
    setBusy(true);
    try {
      await disconnectBrokerAccount(account.id);
      toast.success('Broker removed.');
      if (engineOn && !accounts.some((a) => a.id !== account.id && isReady(a))) {
        setEngineOn(false);
        toast('Trading engine stopped: no broker is connected.', { id: 'engine-stopped' });
      }
      await load();
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  };

  const toggleEngine = () => {
    if (!readyCount) return;
    setEngineOn(!engineRunning);
    toast.success(engineRunning ? 'Trading engine stopped (demo).' : 'Trading engine started (demo).', {
      id: 'engine-toggle',
    });
  };

  // ---------- render ----------

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-4 sm:p-6">
      {/* Header */}
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
          <LayoutDashboard size={22} className="text-indigo-600 dark:text-indigo-400" /> Dashboard
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Connect your brokers and switch the trading engine on or off.
        </p>
      </div>

      {/* 1) Add broker card + broker list */}
      <section aria-labelledby="add-broker-title" className="space-y-3">
        <h2 id="add-broker-title" className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Add a broker
        </h2>

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
          <button
            type="button"
            className={ATM_ADD_CARD}
            onClick={() => setPickerOpen((open) => !open)}
            aria-expanded={pickerOpen}
            aria-controls="broker-picker"
          >
            <CardShine blobTop="bg-indigo-500/20" blobBottom="bg-indigo-500/10" />

            <div className="flex h-full flex-col justify-between">
              <div className="flex items-start justify-between">
                <Chip className="opacity-70" />
                <ChevronDown
                  size={20}
                  className={`transition-transform ${pickerOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </div>

              <div className="flex items-center gap-3">
                <span className="flex size-12 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm">
                  <Plus size={24} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-lg font-semibold text-slate-800 dark:text-slate-100">Add broker</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    {pickerOpen ? 'Pick a broker from the list' : 'Tap to see all brokers'}
                  </span>
                </span>
              </div>
            </div>
          </button>

          {pickerOpen ? (
            <div
              id="broker-picker"
              className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <p className="mb-3 text-sm font-medium text-slate-800 dark:text-slate-200">
                {catalog.length === 0 ? 'No broker is available right now.' : 'Choose a broker'}
              </p>

              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {catalog.map((b) => {
                  const added = addedIds.has(b.id);
                  const available = b.status === BROKER_CATALOG_STATUS.Active;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      disabled={added || !available || busy}
                      title={b.statusMessage ?? undefined}
                      onClick={() => void connect(b)}
                      className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-indigo-400 hover:bg-indigo-50/60 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-slate-200 disabled:hover:bg-transparent dark:border-slate-800 dark:hover:border-indigo-400 dark:hover:bg-indigo-500/10 dark:disabled:hover:border-slate-800"
                    >
                      <span
                        className={`flex size-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br text-sm font-bold text-white ${ACCENT_GRADIENT[accentFor(b.code)]}`}
                        aria-hidden="true"
                      >
                        {b.name.charAt(0)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {b.name}
                        </span>
                        <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{b.code}</span>
                      </span>
                      {added ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          <Check size={14} aria-hidden="true" /> Added
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                          {available
                            ? 'Connect'
                            : b.status === BROKER_CATALOG_STATUS.ComingSoon
                              ? 'Coming soon'
                              : b.status}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="hidden pt-2 text-sm text-slate-500 dark:text-slate-400 lg:block">
              Click the card to see every broker you can connect.
            </p>
          )}
        </div>
      </section>

      {/* 2) Trading engine toggle */}
      <section
        aria-labelledby="engine-title"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex min-w-0 items-center gap-4">
          <span
            className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${engineRunning
                ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
              }`}
          >
            <Zap size={22} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="engine-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Trading engine
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {!readyCount
                ? 'You need a connected, active broker to start the engine.'
                : engineRunning
                  ? 'Demo only: the engine is not linked yet, no orders are placed.'
                  : 'Stopped. No orders will be placed.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${engineRunning
                ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30'
                : 'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
              }`}
          >
            <span
              className={`size-1.5 rounded-full ${engineRunning ? 'animate-pulse bg-emerald-500' : 'bg-slate-400 dark:bg-slate-500'
                }`}
            />
            {engineRunning ? 'ON' : 'OFF'}
          </span>

          <button
            type="button"
            role="switch"
            aria-checked={engineRunning}
            aria-labelledby="engine-title"
            disabled={!readyCount}
            onClick={toggleEngine}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-offset-slate-900 ${engineRunning ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
          >
            <span
              className={`inline-block size-5 rounded-full bg-white shadow transition-transform ${engineRunning ? 'translate-x-6' : 'translate-x-1'
                }`}
            />
          </button>
        </div>
      </section>

      {/* 3) Brokers: ATM jaise cards */}
      <section aria-labelledby="connected-title" className="space-y-3">
        <h2 id="connected-title" className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Your brokers ({accounts.length})
        </h2>

        {loading ? (
          <Loader2 className="mx-auto animate-spin text-slate-400 dark:text-slate-500" size={20} />
        ) : noBroker ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            No broker is connected yet. Use the “Add broker” card above.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {accounts.map((account) => (
              <article
                key={account.id}
                className={`${ATM_CARD} bg-linear-to-br ${ACCENT_GRADIENT[accentFor(account.brokerCode)]}`}
                aria-label={`${account.brokerName} account`}
              >
                <CardShine />

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className={`truncate text-base font-bold leading-tight ${EMBOSS}`}>{account.brokerName}</p>
                    <p className="truncate text-[11px] text-white/70">{account.label || account.brokerCode}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void disconnect(account)}
                    disabled={busy || !account.isActive}
                    title={account.isActive ? 'Disconnect' : 'Please reconnect broker first'}
                    aria-label={`Disconnect ${account.brokerName}`}
                    className="rounded-md p-1 text-white/70 transition hover:bg-white/15 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {account.isActive ? (
                      <Power size={18} className="text-green-400" />
                    ) : (
                      <PowerOff size={18} className="text-red-400" />
                    )}
                  </button>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <Chip />
                  <Wifi size={20} className="rotate-90 text-white/80" aria-hidden="true" />
                </div>

                <p className="mt-3 font-mono text-sm tracking-[0.14em] text-white/90">
                  {maskClientId(account.clientCode ?? '')}
                </p>

                <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-widest text-white/60">Terminal name</p>
                    <p className={`truncate text-sm font-semibold sm:text-base ${EMBOSS}`}>{loggedInName}</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-medium">
                    <span
                      className={`size-1.5 rounded-full ${isReady(account) ? 'bg-emerald-400' : 'bg-amber-400'}`}
                    />
                    {account.isActive ? account.status : 'Inactive'}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {formBrokerId && (
        <BrokerModal
          catalog={catalog}
          account={null}
          initialBrokerId={formBrokerId}
          onClose={() => setFormBrokerId(null)}
          onSaved={() => {
            setFormBrokerId(null);
            setPickerOpen(false);
            void load();
          }}
        />
      )}
    </div>
  );
}
// src/pages/superadmin/SuperAdminStrategies.tsx
// Route: /superadmin/strategies
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers,
  Loader2,
  Power,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { STATUS_FILTER_OPTIONS, STRATEGY_STATUS, type StrategyDetail, type StrategyListItem } from '../../../../admin/api/AdminStrategies';
import { getStrategyAsSuperAdmin, listAllStrategies, setStrategyActiveAsSuperAdmin, testStrategyAsSuperAdmin } from '../api/SuperAdminStrategies';
import { StatusBadge, statusLabel, StrategyInfo, StrategyTestPanel } from '../../../../strategies/StrategyParts';
import { formatDateTime } from '../../../../../lib/format';
import { Button } from '../../../../../design-system';

const PAGE_SIZE = 10;

// NOTE: API errors ka toast axios interceptor already dikhata hai.

export default function SuperAdminStrategies() {
  const [items, setItems] = useState<StrategyListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [activeFilter, setActiveFilter] = useState<'' | 'true' | 'false'>('');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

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
      const res = await listAllStrategies({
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

  const toggleActive = async (s: StrategyListItem) => {
    const next = !s.isActive;
    if (!window.confirm(`${next ? 'Activate' : 'Deactivate'} "${s.name}" for ${s.createdByName}?`)) return;

    setBusyId(s.id);
    try {
      await setStrategyActiveAsSuperAdmin(s.id, next);
      toast.success(next ? 'Strategy activated.' : 'Strategy deactivated.');
      await load();
    } catch {
      /* toast already */
    } finally {
      setBusyId(null);
    }
  };

  const selectClass =
    'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/30';

  const iconBtn =
    'rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100';

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
          <Layers size={22} className="text-indigo-600 dark:text-indigo-400" /> All strategies
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          See every admin’s strategies, test them, or switch them on and off.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or type"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/30"
          id="txtSuperAdminStrategies109" />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className={selectClass}
         id="ddlSuperAdminStrategies116">
          <option value="">All statuses</option>
          {STATUS_FILTER_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </select>
        <select
          value={activeFilter}
          onChange={(e) => {
            setActiveFilter(e.target.value as '' | 'true' | 'false');
            setPage(1);
          }}
          className={selectClass}
         id="ddlSuperAdminStrategies131">
          <option value="">Active and inactive</option>
          <option value="true">Active only</option>
          <option value="false">Inactive only</option>
        </select>
        <Button id="btnRefreshSuperAdminStrategies" variant="outline"
          onClick={() => void load()}
          title="Refresh"
          className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-700" id="tblSuperAdminStrategies154">
            <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Live</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Assigned</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading && items.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-400 dark:text-slate-500">
                    <Loader2 className="mx-auto animate-spin" size={20} />
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-500 dark:text-slate-400">
                    No strategies match these filters.
                  </td>
                </tr>
              )}
              {items.map((s) => {
                const busy = busyId === s.id;
                const canToggle = s.isActive || s.status === STRATEGY_STATUS.Approved;
                return (
                  <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{s.name}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.createdByName}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.strategyType}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={s.status} />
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
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.assignedCount}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {formatDateTime(s.updatedAtIst ?? s.createdAtIst)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-0.5">
                        {busy && <Loader2 size={16} className="mr-1 animate-spin text-slate-400 dark:text-slate-500" />}
                        <button
                          title="View and test"
                          disabled={busy}
                          onClick={() => setViewId(s.id)}
                          className={iconBtn}
                         id="btnSuperAdminStrategies213">
                          <Eye size={16} />
                        </button>
                        <button
                          title={
                            canToggle
                              ? s.isActive
                                ? 'Deactivate'
                                : 'Activate'
                              : 'Only approved strategies can be activated'
                          }
                          disabled={busy || !canToggle}
                          onClick={() => void toggleActive(s)}
                          className={iconBtn}
                         id="btnSuperAdminStrategies221">
                          <Power size={16} className={s.isActive ? 'text-emerald-600 dark:text-emerald-400' : ''} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
          <span>
            {total} {total === 1 ? 'strategy' : 'strategies'}
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:hover:bg-slate-800"
             id="btnSuperAdminStrategies249">
              <ChevronLeft size={16} />
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:hover:bg-slate-800"
             id="btnSuperAdminStrategies259">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {viewId && <DetailModal id={viewId} onClose={() => setViewId(null)} />}
    </div>
  );
}

// ======================================================
// DETAIL + TEST MODAL
// ======================================================

function DetailModal({ id, onClose }: { id: string; onClose: () => void }) {
  const [detail, setDetail] = useState<StrategyDetail | null>(null);

  const loadDetail = useCallback(async () => {
    try {
      setDetail(await getStrategyAsSuperAdmin(id));
    } catch {
      onClose();
    }
  }, [id, onClose]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 dark:bg-black/70">
      <div className="my-8 w-full max-w-3xl rounded-2xl bg-white shadow-xl dark:border dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-700">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {detail ? detail.name : 'Loading…'}
          </h2>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
           id="btnSuperAdminStrategies301">
            <X size={18} />
          </button>
        </div>

        {!detail ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-indigo-600 dark:text-indigo-400" size={24} />
          </div>
        ) : (
          <div className="space-y-5 px-5 py-4">
            <StrategyInfo s={detail} />
            <StrategyTestPanel
              strategyId={detail.id}
              defaultSymbol={detail.defaultSymbol}
              runTest={testStrategyAsSuperAdmin}
              onTested={() => void loadDetail()}
            />
          </div>
        )}
      </div>
    </div>
  );
}

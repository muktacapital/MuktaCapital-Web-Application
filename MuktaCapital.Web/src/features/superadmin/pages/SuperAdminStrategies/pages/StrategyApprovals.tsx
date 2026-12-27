// src/pages/superadmin/StrategyApprovals.tsx
// Route: /superadmin/strategy-approvals
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Loader2,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import type { StrategyDetail, StrategyListItem } from '../../../../admin/api/AdminStrategies';
import { approveStrategy, listPendingStrategies, MAX_COMMENT, MIN_REJECT_COMMENT, rejectStrategy } from '../api/StrategyApprovals';
import { StrategyInfo, StrategyTestPanel } from '../../../../strategies/StrategyParts';
import { getStrategyAsSuperAdmin, testStrategyAsSuperAdmin } from '../api/SuperAdminStrategies';
import { Button, Input } from '../../../../../design-system';
const PAGE_SIZE = 10;

// NOTE: API errors ka toast axios interceptor already dikhata hai.

export default function StrategyApprovals() {
  const [items, setItems] = useState<StrategyListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [reviewId, setReviewId] = useState<string | null>(null);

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
      const res = await listPendingStrategies({ search, page, pageSize: PAGE_SIZE });
      setItems(res.items);
      setTotal(res.totalCount);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
          <ClipboardCheck size={22} className="text-indigo-600 dark:text-indigo-400" /> Strategy approvals
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Test each strategy, then approve it or send it back with a reason.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <Input id="txtPendingStrategySearch"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or type"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/30"
          />
        </div>
        <Button id="btnRefreshPendingStrategies" variant="outline"
          onClick={() => void load()}
          title="Refresh"
          className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-700" id="tblStrategyApprovals93">
            <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Symbol</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3 text-right">Action</th>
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
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500 dark:text-slate-400">
                    Nothing is waiting for approval.
                  </td>
                </tr>
              )}
              {items.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/50">
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{s.name}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.createdByName}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.strategyType}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.defaultSymbol ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">v{s.version}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.submittedAtIst}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setReviewId(s.id)}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                     id="btnStrategyApprovals129">
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
          <span>{total} waiting</span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:hover:bg-slate-800"
             id="btnStrategyApprovals145">
              <ChevronLeft size={16} />
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:hover:bg-slate-800"
             id="btnStrategyApprovals155">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {reviewId && (
        <ReviewModal
          id={reviewId}
          onClose={() => setReviewId(null)}
          onDone={() => {
            setReviewId(null);
            void load();
          }}
        />
      )}
    </div>
  );
}

// ======================================================
// REVIEW MODAL
// ======================================================

function ReviewModal({ id, onClose, onDone }: { id: string; onClose: () => void; onDone: () => void }) {
  const [detail, setDetail] = useState<StrategyDetail | null>(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);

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

  const approve = async () => {
    if (comment.trim().length > MAX_COMMENT) {
      toast.error(`Comment can be at most ${MAX_COMMENT} characters.`, { id: 'rv-len' });
      return;
    }
    setBusy('approve');
    try {
      await approveStrategy(id, comment);
      toast.success('Strategy approved. The admin can now activate it.');
      onDone();
    } catch {
      /* toast already */
    } finally {
      setBusy(null);
    }
  };

  const reject = async () => {
    const c = comment.trim();
    if (c.length < MIN_REJECT_COMMENT) {
      toast.error(`Write a reason of at least ${MIN_REJECT_COMMENT} characters to reject.`, { id: 'rv-reason' });
      return;
    }
    if (c.length > MAX_COMMENT) {
      toast.error(`Comment can be at most ${MAX_COMMENT} characters.`, { id: 'rv-len' });
      return;
    }
    setBusy('reject');
    try {
      await rejectStrategy(id, c);
      toast.success('Strategy rejected and sent back to the admin.');
      onDone();
    } catch {
      /* toast already */
    } finally {
      setBusy(null);
    }
  };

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
           id="btnStrategyApprovals247">
            <X size={18} />
          </button>
        </div>

        {!detail ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-indigo-600 dark:text-indigo-400" size={24} />
          </div>
        ) : (
          <>
            <div className="space-y-5 px-5 py-4">
              <StrategyInfo s={detail} />

              {/* Test chalane ke baad detail dobara aati hai, taaki "tested" status badal jaye */}
              <StrategyTestPanel
                strategyId={detail.id}
                defaultSymbol={detail.defaultSymbol}
                runTest={testStrategyAsSuperAdmin}
                onTested={() => void loadDetail()}
              />

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200" id="lblStrategyApprovals273">
                  Comment{' '}
                  <span className="font-normal text-slate-500 dark:text-slate-400">(required to reject)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={MAX_COMMENT}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell the admin what to fix, or add a note for the approval."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/30"
                id="txtStrategyApprovals277" />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-700">
              <button
                onClick={onClose}
                disabled={busy !== null}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
               id="btnStrategyApprovals289">
                Close
              </button>
              <button
                onClick={() => void reject()}
                disabled={busy !== null}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-300 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-400/40 dark:text-rose-300 dark:hover:bg-rose-500/10"
               id="btnStrategyApprovals296">
                {busy === 'reject' ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                Reject
              </button>
              <button
                onClick={() => void approve()}
                disabled={busy !== null}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50 dark:bg-emerald-500 dark:hover:bg-emerald-400"
               id="btnStrategyApprovals304">
                {busy === 'approve' ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                Approve
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
